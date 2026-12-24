const pool = require("../config/db");

const authorizeAdmin = async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT role
             FROM app_users
             WHERE id = $1`,
            [req.userId]
        );

        if (
            result.rows.length === 0 ||
            result.rows[0].role !== "admin"
        ) {
            return res.status(403).json({
                success: false,
                message: "Admin access required"
            });
        }

        next();

    } catch (error) {
        console.error("Admin authorization error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Authorization failed"
        });
    }
};

module.exports = authorizeAdmin;