const pool = require("../config/db");

const usageLogger = (req, res, next) => {
    const startTime = process.hrtime.bigint();

    const originalJson = res.json.bind(res);

    res.json = (body) => {

        // Capture user ID after successful registration or login
        if (
            ["/auth/register", "/auth/login"].includes(req.path) &&
            body?.success &&
            body?.user?.id
        ) {
            req.userId = body.user.id;
        }

        // Capture error message
        if (res.statusCode >= 400) {
            res.locals.errorMessage =
                body?.message || "Request failed";
        }

        return originalJson(body);
    };

    res.on("finish", async () => {
        try {
            // Skip usage logging endpoint
            if (req.path === "/api/usage") return;

            const latency = Number(
                (process.hrtime.bigint() - startTime) / 1000000n
            );

            await pool.query(
                `INSERT INTO usage_logs
                (
                    user_id,
                    endpoint,
                    method,
                    status_code,
                    latency_ms,
                    error_message
                )
                VALUES ($1, $2, $3, $4, $5, $6)`,
                [
                    req.userId || null,
                    req.originalUrl,
                    req.method,
                    res.statusCode,
                    latency,
                    res.statusCode >= 400
                        ? res.locals.errorMessage || "Request failed"
                        : null
                ]
            );

        } catch (error) {
            console.error(
                "Usage logging error:",
                error.message
            );
        }
    });

    next();
};

module.exports = usageLogger;
