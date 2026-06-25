const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middlewares ───────────────────────────────────────────
app.use(cors()); // Permite peticiones desde Netlify
app.use(express.json());

// ─── Base de datos SQLite ──────────────────────────────────
const db = new sqlite3.Database('./usuarios.db', (err) => {
    if (err) {
        console.error('Error al abrir la base de datos:', err.message);
    } else {
        console.log('Conectado a la base de datos SQLite.');
    }
});

// Crear tabla si no existe
db.run(`
    CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        correo TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        telefono TEXT,
        direccion TEXT,
        cp TEXT,
        referencia TEXT,
        fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`, (err) => {
    if (err) {
        console.error('Error al crear la tabla:', err.message);
    } else {
        console.log('Tabla usuarios lista.');
    }
});

// ─── RUTAS ─────────────────────────────────────────────────

// POST /api/usuarios → Guardar un usuario desde perfil.html
app.post('/api/usuarios', (req, res) => {
    const { nombre, correo, password, telefono, direccion, cp, referencia } = req.body;

    if (!nombre || !correo || !password) {
        return res.status(400).json({ error: 'Nombre, correo y contraseña son obligatorios.' });
    }

    const sql = `
        INSERT INTO usuarios (nombre, correo, password, telefono, direccion, cp, referencia)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(correo) DO UPDATE SET
            nombre = excluded.nombre,
            password = excluded.password,
            telefono = excluded.telefono,
            direccion = excluded.direccion,
            cp = excluded.cp,
            referencia = excluded.referencia
    `;

    db.run(sql, [nombre, correo, password, telefono, direccion, cp, referencia], function (err) {
        if (err) {
            console.error('Error al guardar usuario:', err.message);
            return res.status(500).json({ error: 'Error interno al guardar.' });
        }
        res.status(200).json({ message: 'Usuario guardado correctamente.', id: this.lastID });
    });
});

// GET /api/usuarios → Obtener todos los usuarios para clientes.html
app.get('/api/usuarios', (req, res) => {
    db.all('SELECT id, nombre, correo, telefono, direccion, cp, referencia FROM usuarios', [], (err, rows) => {
        if (err) {
            console.error('Error al obtener usuarios:', err.message);
            return res.status(500).json({ error: 'Error interno al obtener usuarios.' });
        }
        res.status(200).json(rows);
    });
});

// GET / → Ruta raíz para verificar que el servidor corre
app.get('/', (req, res) => {
    res.json({ status: 'ok', message: 'Ceramic National API corriendo.' });
});

// ─── Iniciar servidor ──────────────────────────────────────
app.listen(PORT, () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
});
