const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const dotenv = require("dotenv");

const usageLogger = require("./middleware/usageLogger");
const authenticateToken = require("./middleware/authenticateToken");
const authorizeAdmin = require("./middleware/authorizeAdmin");
const pool = require("./config/db");

dotenv.config();

const app = express();

app.use(express.json());
app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true
}));
app.use(usageLogger);

// ==========================================
// CONFIGURATION
// ==========================================

const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET;
const AI_SERVER_URL = process.env.AI_SERVER_URL || "http://127.0.0.1:5000";

if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is missing in .env");
}

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 20 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype !== "application/pdf") {
            return cb(new Error("Only PDF files are allowed"));
        }
        cb(null, true);
    }
});

async function initializeDatabase() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS app_users (
            id BIGSERIAL PRIMARY KEY,
            name VARCHAR(150) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role VARCHAR(30) DEFAULT 'associate',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS matters (
            id BIGSERIAL PRIMARY KEY,
            user_id BIGINT REFERENCES app_users(id) ON DELETE CASCADE,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            status VARCHAR(30) DEFAULT 'active',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS threads (
            id BIGSERIAL PRIMARY KEY,
            matter_id BIGINT REFERENCES matters(id) ON DELETE CASCADE,
            message_role VARCHAR(20) NOT NULL,
            content TEXT NOT NULL,
            success BOOLEAN DEFAULT TRUE,
            answer TEXT,
            sections JSONB DEFAULT '[]'::jsonb,
            status VARCHAR(30) DEFAULT 'completed',
            latency_ms INTEGER,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS pinned_sections (
            id BIGSERIAL PRIMARY KEY,
            matter_id BIGINT REFERENCES matters(id) ON DELETE CASCADE,
            heading TEXT NOT NULL,
            section_text TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(matter_id, heading)
        );

        CREATE TABLE IF NOT EXISTS usage_logs (
            id BIGSERIAL PRIMARY KEY,
            user_id BIGINT REFERENCES app_users(id) ON DELETE SET NULL,
            endpoint VARCHAR(255),
            status_code INTEGER,
            method VARCHAR(10),
            latency_ms INTEGER,
            error_message TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS ai_usage (
            id BIGSERIAL PRIMARY KEY,
            user_id BIGINT REFERENCES app_users(id) ON DELETE CASCADE,
            matter_id BIGINT REFERENCES matters(id) ON DELETE SET NULL,

            prompt_tokens INTEGER DEFAULT 0,
            completion_tokens INTEGER DEFAULT 0,
            total_tokens INTEGER DEFAULT 0,

            successful_requests INTEGER DEFAULT 0,
            execution_time FLOAT DEFAULT 0,

            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX IF NOT EXISTS idx_ai_usage_user
        ON ai_usage(user_id);

        CREATE INDEX IF NOT EXISTS idx_usage_logs_user
        ON usage_logs(user_id);

        CREATE INDEX IF NOT EXISTS idx_usage_logs_created
        ON usage_logs(created_at);

        CREATE INDEX IF NOT EXISTS idx_ai_usage_created
        ON ai_usage(created_at);

        CREATE INDEX IF NOT EXISTS idx_matters_user
        ON matters(user_id);

        CREATE INDEX IF NOT EXISTS idx_threads_matter
        ON threads(matter_id);

        CREATE INDEX IF NOT EXISTS idx_pinned_matter
        ON pinned_sections(matter_id);
    `);

    console.log("PostgreSQL tables initialized");
}


const generateToken = (user) => {
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
};


async function getOwnedMatter(matterId, userId) {
    const result = await pool.query(
        `SELECT *
         FROM matters
         WHERE id = $1 AND user_id = $2`,
        [matterId, userId]
    );

    return result.rows[0] || null;
}



app.post("/auth/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await pool.query(
            "SELECT id FROM app_users WHERE email = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO app_users (name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, name, email, role`,
            [name.trim(), normalizedEmail, hashedPassword]
        );

        const user = result.rows[0];
        const token = generateToken(user);

        return res.status(201).json({
            success: true,
            message: "Registration successful",
            token,
            user
        });

    } catch (error) {
        console.error("Register error:", error.message);
        res.status(500).json({
            success: false,
            message: "Registration failed"
        });
    }
});

app.post("/auth/register-admin", async (req, res) => {
    try {
        const { name, email, password, adminSecret } = req.body;

        // Validate fields
        if (!name || !email || !password || !adminSecret) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        // Verify admin registration secret
        if (adminSecret !== process.env.ADMIN_REGISTER_SECRET) {
            return res.status(403).json({
                success: false,
                message: "Invalid admin registration secret"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check if email already exists
        const existingUser = await pool.query(
            "SELECT id FROM app_users WHERE email = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Register admin
        const result = await pool.query(
            `INSERT INTO app_users
                (name, email, password_hash, role)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, email, role`,
            [
                name.trim(),
                normalizedEmail,
                hashedPassword,
                "admin"
            ]
        );

        const user = result.rows[0];
        const token = generateToken(user);

        return res.status(201).json({
            success: true,
            message: "Admin registration successful",
            token,
            user
        });

    } catch (error) {
        console.error("Admin registration error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Admin registration failed"
        });
    }
});

app.post("/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const result = await pool.query(
            `SELECT id, name, email, password_hash, role
             FROM app_users
             WHERE email = $1`,
            [email.trim().toLowerCase()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const user = result.rows[0];

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const token = generateToken(user);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
});

app.get("/auth/me", authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, name, email, role
             FROM app_users WHERE id = $1`,
            [req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.json({
            success: true,
            user: result.rows[0]
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Could not fetch user"
        });
    }
});

 // CREATE MATTER
app.post("/api/matters", authenticateToken, async (req, res) => {
    const client = await pool.connect();

    try {
        const { question } = req.body;

        if (typeof question !== "string" || !question.trim()) {
            return res.status(400).json({
                success: false,
                message: "Question is required"
            });
        }

        const userQuestion = question.trim();

        // STEP 1: Create matter using user's question
        const title = userQuestion.slice(0, 255);
        const description = "";

        await client.query("BEGIN");

        const matterResult = await client.query(
            `INSERT INTO matters (user_id, title, description)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [req.userId, title, description]
        );

        const matter = matterResult.rows[0];

        // STEP 2: Save user's first question
        const userMessageResult = await client.query(
            `INSERT INTO threads
             (matter_id, message_role, content, status)
             VALUES ($1, 'user', $2, 'processing')
             RETURNING *`,
            [matter.id, userQuestion]
        );

        await client.query("COMMIT");

        // STEP 3: Send question to Python AI server
        const startTime = Date.now();

        let aiData;

        try {
            const aiResponse = await fetch(
                `${process.env.AI_SERVER_URL}/chat`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        question: userQuestion
                    })
                }
            );

            if (!aiResponse.ok) {
                throw new Error("AI server request failed");
            }

            aiData = await aiResponse.json();

            if (
                aiData.success !== true ||
                typeof aiData.answer !== "string" ||
                !Array.isArray(aiData.sections)
            ) {
                throw new Error("Invalid AI server response");
            }

        } catch (aiError) {
            console.error("AI server error:", aiError.message);

            await pool.query(
                `UPDATE threads
                 SET status = 'failed'
                 WHERE id = $1`,
                [userMessageResult.rows[0].id]
            );

            return res.status(502).json({
                success: false,
                message: "AI research failed. Please try again.",
                matterId: matter.id
            });
        }

        const latency = Date.now() - startTime;
        
        await pool.query(
           `UPDATE threads
            SET status = 'completed'
            WHERE id = $1`,
            [userMessageResult.rows[0].id]
        );

        // STEP 4: Save AI response
        const assistantResult = await pool.query(
            `INSERT INTO threads
             (matter_id, message_role, content, success,
              answer, sections, status, latency_ms)
             VALUES ($1, 'assistant', $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
                matter.id,
                aiData.answer,
                aiData.success,
                aiData.answer,
                JSON.stringify(aiData.sections),
                "completed",
                latency
            ]
        );

        // STEP 5: Update matter activity
        await pool.query(
            `UPDATE matters
             SET updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [matter.id]
        );

// STEP 8: Save AI token usage
        const usage = aiData.usage || {};

await pool.query(
    `INSERT INTO ai_usage
     (user_id, matter_id, prompt_tokens, completion_tokens,
      total_tokens, successful_requests, execution_time)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
        req.userId,
        matter.id,
        usage.prompt_tokens || 0,
        usage.completion_tokens || 0,
        usage.total_tokens || 0,
        usage.successful_requests || 0,
        usage.execution_time || latency / 1000
    ]
);

        // STEP 6: Return everything to frontend
        return res.status(201).json({
            success: true,
            matter,
            messages: [
                userMessageResult.rows[0],
                assistantResult.rows[0]
            ]
        });

    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});

        console.error("Create matter error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not create research matter"
        });

    } finally {
        client.release();
    }
});

// CONTINUE EXISTING MATTER
app.post(
    "/api/matters/:matterId/chat",
    authenticateToken,
    async (req, res) => {
        try {
            const { question } = req.body;
            const { matterId } = req.params;

            if (typeof question !== "string" || !question.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Question is required"
                });
            }

            // STEP 1: Verify matter ownership
            const matter = await getOwnedMatter(
                matterId,
                req.userId
            );

            if (!matter) {
                return res.status(404).json({
                    success: false,
                    message: "Matter not found"
                });
            }

            const userQuestion = question.trim();

            // STEP 2: Get previous 10 messages
            const historyResult = await pool.query(
                `SELECT message_role, content
                 FROM threads
                 WHERE matter_id = $1
                 AND status = 'completed'
                 ORDER BY created_at DESC, id DESC
                 LIMIT 6`,
                [matter.id]
            );

            // Reverse to maintain chronological order
            const history = historyResult.rows.reverse().map(message => ({
                role: message.message_role,
                content: message.content
            }));

            // STEP 3: Save current user question
            const userMessageResult = await pool.query(
                `INSERT INTO threads
                 (matter_id, message_role, content, status)
                 VALUES ($1, 'user', $2, 'processing')
                 RETURNING *`,
                [matter.id, userQuestion]
            );

            const userMessage = userMessageResult.rows[0];

            // STEP 4: Send question and history to Python AI server
            const startTime = Date.now();

            let aiData;

            try {
                const aiResponse = await fetch(
                    `${process.env.AI_SERVER_URL}/chat`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            question: userQuestion,
                            history: history
                        }),
                        signal: AbortSignal.timeout(120000)
                    }
                );

                if (!aiResponse.ok) {
                    throw new Error("AI server request failed");
                }

                aiData = await aiResponse.json();

                if (
                    typeof aiData.answer !== "string" ||
                    !Array.isArray(aiData.sections)
                ) {
                    throw new Error("Invalid AI response");
                }

            } catch (aiError) {
                console.error("AI server error:", aiError.message);

                await pool.query(
                    `UPDATE threads
                     SET status = 'failed'
                     WHERE id = $1`,
                    [userMessage.id]
                );


                return res.status(502).json({
                    success: false,
                    message: "AI research failed. Please try again.",
                    matterId: matter.id,
                    userMessage
                });
            }

            const latency = Date.now() - startTime;

            // STEP 5: Update user message status
            await pool.query(
                `UPDATE threads
                 SET status = 'completed'
                 WHERE id = $1`,
                [userMessage.id]
            );

            // STEP 6: Save AI response
            const assistantResult = await pool.query(
                `INSERT INTO threads
                 (matter_id, message_role, content, success,
                  answer, sections, status, latency_ms)
                 VALUES ($1, 'assistant', $2, $3, $4, $5, $6, $7)
                 RETURNING *`,
                [
                    matter.id,
                    aiData.answer,
                    aiData.success === true,
                    aiData.answer,
                    JSON.stringify(aiData.sections),
                    "completed",
                    latency
                ]
            );

            // STEP 7: Update matter activity
            await pool.query(
                `UPDATE matters
                 SET updated_at = CURRENT_TIMESTAMP
                 WHERE id = $1`,
                [matter.id]
            );

// STEP 6: Save AI token usage
const usage = aiData.usage || {};

await pool.query(
    `INSERT INTO ai_usage
     (user_id, matter_id, prompt_tokens, completion_tokens,
      total_tokens, successful_requests, execution_time)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
        req.userId,
        matter.id,
        usage.prompt_tokens || 0,
        usage.completion_tokens || 0,
        usage.total_tokens || 0,
        usage.successful_requests || 0,
        usage.execution_time || latency / 1000
    ]
);

            // STEP 8: Return response to frontend
            return res.status(200).json({
                success: true,
                matterId: matter.id,
                messages: [
                    {
                        ...userMessage,
                        status: "completed"
                    },
                    assistantResult.rows[0]
                ]
            });

        } catch (error) {
            console.error("Continue matter error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Could not process your question"
            });
        }
    }
);

// GET ALL MATTERS
app.get("/api/matters", authenticateToken, async (req, res) => {
    try {
        // Prevent browser caching
        res.set({
            "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
            "Pragma": "no-cache",
            "Expires": "0"
        });

        const result = await pool.query(
            `SELECT
                id,
                title,
                description,
                status,
                created_at,
                updated_at
             FROM matters
             WHERE user_id = $1
             ORDER BY updated_at DESC`,
            [req.userId]
        );


        return res.status(200).json({
            success: true,
            total: result.rows.length,
            matters: result.rows
        });

    } catch (error) {
        console.error("Fetch matters error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch matters"
        });
    }
});

// GET SINGLE MATTER WITH THREADS AND PINNED SECTIONS
app.get("/api/matters/:matterId", authenticateToken, async (req, res) => {
    try {
        const matter = await getOwnedMatter(
            req.params.matterId,
            req.userId
        );

        if (!matter) {
            return res.status(404).json({
                success: false,
                message: "Matter not found"
            });
        }

        // Fetch conversation messages
        const threadsResult = await pool.query(
            `SELECT *
             FROM threads
             WHERE matter_id = $1
             ORDER BY created_at ASC`,
            [matter.id]
        );

        // Fetch pinned legal sections
        const pinnedResult = await pool.query(
            `SELECT *
             FROM pinned_sections
             WHERE matter_id = $1
             ORDER BY created_at DESC`,
            [matter.id]
        );

        res.json({
            success: true,
            matter: {
                ...matter,
                threads: threadsResult.rows,
                pinned_sections: pinnedResult.rows
            }
        });

    } catch (error) {
        console.error("Get matter error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not fetch matter"
        });
    }
});

// DELETE MATTER
app.delete("/api/matters/:matterId", authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `DELETE FROM matters
             WHERE id = $1 AND user_id = $2
             RETURNING id`,
            [req.params.matterId, req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Matter not found"
            });
        }

        res.json({
            success: true,
            message: "Matter deleted"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Could not delete matter"
        });
    }
});

// PIN A SECTION
app.post(
    "/api/matters/:matterId/pins",
    authenticateToken,
    async (req, res) => {
        try {
            const matter = await getOwnedMatter(
                req.params.matterId,
                req.userId
            );

            if (!matter) {
                return res.status(404).json({
                    success: false,
                    message: "Matter not found"
                });
            }

            const { heading, text } = req.body;

            if (!heading?.trim() || !text?.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Heading and text are required"
                });
            }

            const result = await pool.query(
                `INSERT INTO pinned_sections
                 (matter_id, heading, section_text)
                 VALUES ($1, $2, $3)
                 ON CONFLICT (matter_id, heading)
                 DO UPDATE SET
                    section_text = EXCLUDED.section_text
                 RETURNING *`,
                [matter.id, heading.trim(), text.trim()]
            );

            res.status(201).json({
                success: true,
                pinnedSection: result.rows[0]
            });

        } catch (error) {
            console.error("Pin section error:", error.message);

            res.status(500).json({
                success: false,
                message: "Could not pin section"
            });
        }
    }
);

// GET PINNED SECTIONS
app.get(
    "/api/matters/:matterId/pins",
    authenticateToken,
    async (req, res) => {
        try {
            const matter = await getOwnedMatter(
                req.params.matterId,
                req.userId
            );

            if (!matter) {
                return res.status(404).json({
                    success: false,
                    message: "Matter not found"
                });
            }

            const result = await pool.query(
                `SELECT *
                 FROM pinned_sections
                 WHERE matter_id = $1
                 ORDER BY created_at DESC`,
                [matter.id]
            );

            res.json({
                success: true,
                pinnedSections: result.rows
            });

        } catch (error) {
            console.error("Get pins error:", error.message);

            res.status(500).json({
                success: false,
                message: "Could not fetch pinned sections"
            });
        }
    }
);

// REMOVE PINNED SECTION
app.delete(
    "/api/matters/:matterId/pins/:pinId",
    authenticateToken,
    async (req, res) => {
        try {
            const matter = await getOwnedMatter(
                req.params.matterId,
                req.userId
            );

            if (!matter) {
                return res.status(404).json({
                    success: false,
                    message: "Matter not found"
                });
            }

            const result = await pool.query(
                `DELETE FROM pinned_sections
                 WHERE id = $1 AND matter_id = $2
                 RETURNING id`,
                [req.params.pinId, matter.id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Pinned section not found"
                });
            }

            res.json({
                success: true,
                message: "Pinned section removed"
            });

        } catch (error) {
            console.error("Remove pin error:", error.message);

            res.status(500).json({
                success: false,
                message: "Could not remove pinned section"
            });
        }
    }
);

// SEARCH LEGAL DOCUMENTS
app.get(
    "/api/documents/search",
    authenticateToken,
    async (req, res) => {
        try {
            const query = req.query.q?.trim();

            // STEP 1: Validate search query
            if (!query) {
                return res.status(400).json({
                    success: false,
                    message: "Search query is required."
                });
            }

            // STEP 2: Call Python AI server
            let aiData;

            try {
                const aiResponse = await fetch(
                    `${process.env.AI_SERVER_URL}/documents/search?q=${encodeURIComponent(query)}`,
                    {
                        method: "GET",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        signal: AbortSignal.timeout(120000)
                    }
                );

                if (!aiResponse.ok) {
                    throw new Error(
                        `AI server returned status ${aiResponse.status}`
                    );
                }

                aiData = await aiResponse.json();

                // STEP 3: Validate AI response
                if (
                    aiData.success !== true ||
                    !Array.isArray(aiData.results)
                ) {
                    throw new Error("Invalid AI server response");
                }

            } catch (aiError) {
                console.error(
                    "Legal document search AI error:",
                    aiError.message
                );

                return res.status(502).json({
                    success: false,
                    message: "Unable to search legal documents. Please try again."
                });
            }

            // STEP 4: Return search results
            return res.status(200).json({
                success: true,
                query: aiData.query,
                total: aiData.total,
                results: aiData.results
            });

        } catch (error) {
            console.error(
                "Document search error:",
                error.message
            );

            return res.status(500).json({
                success: false,
                message: "Could not search legal documents."
            });
        }
    }
);

 // GET ALL LEGAL DOCUMENTS
app.get(
    "/api/documents",
    authenticateToken,
    async (req, res) => {
        try {
            const flaskUrl = `${process.env.AI_SERVER_URL}/documents`;


            const aiResponse = await fetch(flaskUrl, {
                method: "GET",
                signal: AbortSignal.timeout(30000)
            });


            const responseText = await aiResponse.text();


            if (!aiResponse.ok) {
                throw new Error(
                    `Flask returned ${aiResponse.status}: ${responseText}`
                );
            }

            const aiData = JSON.parse(responseText);

            if (
                aiData.success !== true ||
                !Array.isArray(aiData.documents)
            ) {
                throw new Error("Invalid Flask response");
            }

            return res.status(200).json({
                success: true,
                total: aiData.total,
                documents: aiData.documents
            });

        } catch (error) {
            console.error("Document API error:", error);

            return res.status(502).json({
                success: false,
                message: "Unable to fetch legal documents.",
                details: error.message
            });
        }
    }
);

 // DOWNLOAD LEGAL DOCUMENT
app.get(
    "/api/documents/:filename/download",
    authenticateToken,
    async (req, res) => {
        try {
            const { filename } = req.params;

            // STEP 1: Validate filename
            if (
                !filename ||
                filename !== filename.split(/[\\/]/).pop() ||
                filename.includes("..")
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid document filename."
                });
            }

            // STEP 2: Request PDF from Python AI server
            const aiResponse = await fetch(
                `${process.env.AI_SERVER_URL}/documents/${encodeURIComponent(filename)}/download`,
                {
                    method: "GET",
                    signal: AbortSignal.timeout(60000)
                }
            );

            // STEP 3: Handle errors
            if (!aiResponse.ok) {
                if (aiResponse.status === 404) {
                    return res.status(404).json({
                        success: false,
                        message: "Document not found."
                    });
                }

                throw new Error(
                    `AI server returned status ${aiResponse.status}`
                );
            }

            // STEP 4: Set response headers
            res.setHeader(
                "Content-Type",
                aiResponse.headers.get("content-type") || "application/pdf"
            );

            res.setHeader(
                "Content-Disposition",
                `attachment; filename="${encodeURIComponent(filename)}"`
            );

            // STEP 5: Stream PDF to frontend
            const { Readable } = await import("node:stream");

            Readable.fromWeb(aiResponse.body).pipe(res);

        } catch (error) {
            console.error(
                "Download document error:",
                error.message
            );

            if (!res.headersSent) {
                return res.status(502).json({
                    success: false,
                    message: "Unable to download document."
                });
            }

            res.destroy(error);
        }
    }
);

// GET USER AI TOKEN USAGE
app.get("/api/usage", authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                COALESCE(SUM(prompt_tokens), 0) AS prompt_tokens,
                COALESCE(SUM(completion_tokens), 0) AS completion_tokens,
                COALESCE(SUM(total_tokens), 0) AS total_tokens,
                COALESCE(SUM(successful_requests), 0) AS successful_requests,
                COALESCE(ROUND(SUM(execution_time)::numeric, 2), 0) AS execution_time,
                COUNT(*) AS total_queries
             FROM ai_usage
             WHERE user_id = $1`,
            [req.userId]
        );

        return res.status(200).json({
            success: true,
            usage: result.rows[0]
        });

    } catch (error) {
        console.error("Get user AI usage error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not fetch user AI usage"
        });
    }
});

// USAGE LOGS
app.get(
    "/api/userlogs",
    authenticateToken,
    authorizeAdmin,
    async (req, res) => {
        try {
            const { endpoint } = req.query;

            let query = `
                SELECT
                    ul.id,
                    ul.user_id,
                    u.name,
                    u.email,
                    ul.endpoint,
                    ul.method,
                    ul.status_code,
                    ul.latency_ms,
                    ul.error_message,
                    ul.created_at
                FROM usage_logs ul
                LEFT JOIN app_users u
                    ON ul.user_id = u.id
            `;

            const values = [];

            if (endpoint && endpoint !== "all") {
                query += ` WHERE ul.endpoint = $1`;
                values.push(endpoint);
            }

            query += `
                ORDER BY ul.created_at DESC
                LIMIT 100
            `;

            const result = await pool.query(query, values);

            res.json({
                success: true,
                logs: result.rows
            });

        } catch (error) {
            console.error("Usage logs error:", error);

            res.status(500).json({
                success: false,
                message: "Could not fetch usage logs"
            });
        }
    }
);


// HEALTH CHECK
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Legal Research API is running"
    });
});


// ERROR HANDLER
app.use((err, req, res, next) => {
    console.error("Server error:", err.message);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Internal server error"
    });
});


async function startServer() {
    try {
        await pool.query("SELECT 1");
        console.log("PostgreSQL connected");

        await initializeDatabase();

        app.listen(PORT, () => {
            console.log(`Node server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
}

startServer();
