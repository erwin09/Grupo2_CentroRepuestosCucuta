const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');
require('dotenv').config();

const requiredVariables = [
    'SUPERADMIN_NUM_DOC',
    'SUPERADMIN_TIP_DOC',
    'SUPERADMIN_NOMBRE',
    'SUPERADMIN_APELLIDOS',
    'SUPERADMIN_TELEFONO',
    'SUPERADMIN_EMAIL',
    'SUPERADMIN_PASSWORD'
];

function getSuperadminConfig() {
    const missing = requiredVariables.filter(variable => !process.env[variable]);
    if (missing.length > 0) {
        throw new Error(`Faltan variables de bootstrap: ${missing.join(', ')}`);
    }

    return {
        Num_doc: process.env.SUPERADMIN_NUM_DOC,
        tip_doc: process.env.SUPERADMIN_TIP_DOC,
        nombre_usuario: process.env.SUPERADMIN_NOMBRE,
        apellidos: process.env.SUPERADMIN_APELLIDOS,
        telefono: process.env.SUPERADMIN_TELEFONO,
        email: process.env.SUPERADMIN_EMAIL,
        direccion: process.env.SUPERADMIN_DIRECCION || null,
        contrasena: process.env.SUPERADMIN_PASSWORD
    };
}

async function main() {
    const config = getSuperadminConfig();
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        connectionLimit: 1,
        timezone: 'Z'
    });
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();
        const [existingUsers] = await connection.query(
            'SELECT Num_doc FROM usuarios WHERE Num_doc = ? FOR UPDATE',
            [config.Num_doc]
        );

        let userDocument = config.Num_doc;
        if (existingUsers.length === 0) {
            const passwordHash = await bcrypt.hash(config.contrasena, 12);
            await connection.query(
                `INSERT INTO usuarios
          (Num_doc, tip_doc, nombre_usuario, apellidos, telefono, email, rol, estado, direccion, contrasena, fecha_registro)
        VALUES (?, ?, ?, ?, ?, ?, 'superadmin', 1, ?, ?, CURRENT_DATE)`,
                [
                    config.Num_doc,
                    config.tip_doc,
                    config.nombre_usuario,
                    config.apellidos,
                    config.telefono,
                    config.email,
                    config.direccion,
                    passwordHash
                ]
            );
        } else {
            const [assignedRoles] = await connection.query(
                `SELECT r.nombre
         FROM usuario_roles ur
         INNER JOIN roles r ON r.id = ur.rol_id
         WHERE ur.usuario_num_doc = ?
           AND ur.deleted_at IS NULL
           AND r.nombre = 'superadmin'`,
                [config.Num_doc]
            );

            if (assignedRoles.length === 0) {
                throw new Error('El documento indicado ya pertenece a otro usuario y no tiene rol superadmin');
            }
        }

        await connection.query(
            `INSERT INTO usuario_roles (usuario_num_doc, rol_id)
       SELECT ?, id FROM roles WHERE nombre = 'superadmin'
       ON DUPLICATE KEY UPDATE deleted_at = NULL, deleted_by = NULL, updated_at = CURRENT_TIMESTAMP`,
            [userDocument]
        );

        await connection.commit();
        console.log('Bootstrap de superadmin completado.');
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
        await pool.end();
    }
}

main().catch(error => {
    console.error('Error en bootstrap de superadmin:', error.message);
    process.exitCode = 1;
});
