const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path'); // <- AGREGAMOS ESTO

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Usamos path.join para asegurarnos de que la ruta sea correcta y cree el archivo en esta misma carpeta
const dbPath = path.join(__dirname, 'usuarios.db');

// Conexión a la base de datos (se creará automáticamente si no existe)
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error al conectar con SQLite:', err.message);
    } else {
        console.log('Conexión exitosa a usuarios.db en la ruta:', dbPath);
        
        // Vamos a asegurarnos de que la tabla exista apenas se conecte
        db.run(`CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            password TEXT NOT NULL,
            correo TEXT UNIQUE NOT NULL,
            telefono TEXT,
            direccion TEXT,
            cp TEXT,
            referencia TEXT
        )`, (err) => {
            if (err) {
                console.error("Error al crear la tabla:", err.message);
            } else {
                console.log("Tabla 'usuarios' lista para usarse.");
            }
        });
    }
});

// Endpoint para recibir los datos del registro
app.post('/api/registro', (req, res) => {
    const { nombre, password, correo, telefono, direccion, cp, referencia } = req.body;

    const query = `INSERT INTO usuarios (nombre, password, correo, telefono, direccion, cp, referencia) 
                   VALUES (?, ?, ?, ?, ?, ?, ?)`;

    db.run(query, [nombre, password, correo, telefono, direccion, cp, referencia], function(err) {
        if (err) {
            console.error(err.message);
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(400).json({ error: "Este correo electrónico ya está registrado." });
            }
            return res.status(500).json({ error: "Error interno al guardar en la base de datos." });
        }
        res.status(200).json({ success: true, message: "Datos guardados correctamente", id: this.lastID });
    });
});

// Endpoint para obtener y mostrar todos los usuarios
app.get('/api/usuarios', (req, res) => {
    const query = `SELECT id, nombre, correo, telefono, direccion, cp, referencia FROM usuarios`;
    
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ error: "Error al consultar la base de datos." });
        }
        res.status(200).json(rows);
    });
});

app.listen(PORT, () => {
    console.log(`Servidor activo en http://localhost:${PORT}`);
});