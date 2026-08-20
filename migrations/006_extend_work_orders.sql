ALTER TABLE mantenimientos
  ADD COLUMN tipo_trabajo ENUM('preventivo', 'correctivo', 'diagnostico', 'inspeccion', 'otro') NOT NULL DEFAULT 'correctivo',
  ADD COLUMN estado_trabajo ENUM('pendiente', 'asignado', 'en_proceso', 'pausado', 'terminado', 'cancelado') NOT NULL DEFAULT 'pendiente',
  ADD COLUMN fecha_inicio DATE DEFAULT NULL,
  ADD COLUMN fecha_fin DATE DEFAULT NULL,
  ADD COLUMN observaciones TEXT DEFAULT NULL;

ALTER TABLE detalles_servicio
  ADD COLUMN tecnico_id BIGINT UNSIGNED DEFAULT NULL,
  ADD COLUMN descripcion_trabajo TEXT DEFAULT NULL,
  ADD COLUMN valor_labor DECIMAL(12,2) DEFAULT NULL,
  ADD COLUMN porcentaje_aplicado DECIMAL(5,2) DEFAULT NULL,
  ADD COLUMN valor_tecnico DECIMAL(12,2) DEFAULT NULL,
  ADD COLUMN mantenimiento_tecnico_id BIGINT UNSIGNED DEFAULT NULL;

ALTER TABLE detalles_servicio
  ADD INDEX idx_detalles_servicio_tecnico (tecnico_id),
  ADD CONSTRAINT fk_detalles_servicio_tecnico FOREIGN KEY (tecnico_id) REFERENCES tecnicos (id) ON UPDATE CASCADE ON DELETE SET NULL;
