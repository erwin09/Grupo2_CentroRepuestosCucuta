const auditRequest = (req, res, next) => {
    if (!req.user || !req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        return next();
    }

    delete req.body.created_by;
    delete req.body.updated_by;
    delete req.body.deleted_by;
    delete req.body.deleted_at;

    if (req.method === 'POST') {
        req.body.created_by = req.user.sub;
        req.body.updated_by = req.user.sub;
    }

    if (['PUT', 'PATCH'].includes(req.method)) {
        req.body.updated_by = req.user.sub;
    }

    return next();
};

module.exports = auditRequest;
