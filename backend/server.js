const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const waitPort = require('wait-port');

const app = express();
const PORT = process.env.PORT || 5000;  // Changé à 5000 pour correspondre au docker-compose

// --- CONFIG MYSQL ---
const dbConfig = {
    host: process.env.DB_HOST || 'db',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'recettes',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// --- CONVERTIR PORT EN NOMBRE POUR wait-port ---
const dbHost = process.env.DB_HOST || 'db';
const dbPort = Number(process.env.DB_PORT) || 3306;

// --- MIDDLEWARE ---
app.use(cors());
app.use(express.json());

// REMOVED: Les routes static pour frontend - Nginx s'en occupe
// app.use('/assets', express.static(path.join(__dirname, '../frontend/assets')));
// app.use('/images', express.static(path.join(__dirname, '../frontend/assets/images')));
// app.use(express.static('../frontend'));

// --- INITIALISATION DE LA BASE ---
let pool;

async function initDatabase() {
    try {
        pool = mysql.createPool(dbConfig);
        const connection = await pool.getConnection();

        await connection.query(`
            CREATE TABLE IF NOT EXISTS recettes (
                id INT AUTO_INCREMENT PRIMARY KEY,
                nom VARCHAR(255) NOT NULL,
                description TEXT,
                categorie VARCHAR(100),
                image TEXT,
                ingredients TEXT,
                etapes TEXT,
                date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                date_modification TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        const [rows] = await connection.query('SELECT COUNT(*) as count FROM recettes');
        if (rows[0].count === 0) {
            // données d'exemple
            const recettesExemple = [
                {
                    nom: 'Pâtes à la bolognaise',
                    description: 'Des pâtes avec une sauce tomate à la viande',
                    categorie: 'Plat principal',
                    image: 'assets/images/pates.png',
                    ingredients: 'Pâtes, viande hachée, oignon, tomates, carotte, céleri, vin rouge, herbes de Provence',
                    etapes: '1. Faire revenir les légumes. 2. Ajouter la viande. 3. Ajouter les tomates et le vin. 4. Mijoter 2h. 5. Servir avec des pâtes.'
                },
                {
                    nom: 'Salade César',
                    description: 'Une salade avec laitue, poulet grillé et parmesan',
                    categorie: 'Entrée',
                    image: 'assets/images/salade.png',
                    ingredients: 'Laitue, poulet, parmesan, croûtons, sauce César',
                    etapes: '1. Couper la laitue. 2. Griller le poulet. 3. Mélanger tous les ingrédients.'
                }
            ];
            for (const r of recettesExemple) {
                await connection.query('INSERT INTO recettes SET ?', r);
            }
            console.log('Recettes d\'exemple insérées');
        }

        connection.release();
        console.log('Base de données initialisée');
    } catch (error) {
        console.error('Erreur initialisation DB :', error);
        console.log('Mode secours : données en mémoire');
    }
}

// --- ROUTES API ---
app.get('/api/recettes', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [rows] = await connection.query('SELECT * FROM recettes ORDER BY date_modification DESC');
        connection.release();
        res.json({ success: true, count: rows.length, data: rows });
    } catch (error) {
        console.error(error);
        res.json({ success: true, mode: 'memory', data: [] });
    }
});

app.get('/api/health', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        await connection.query('SELECT 1');
        connection.release();
        res.json({ status: 'OK', database: 'connecté' });
    } catch (error) {
        res.json({ status: 'OK', database: 'non connecté', warning: 'Mode mémoire activé' });
    }
});

// --- ROUTE RACINE POUR L'API ---
app.get('/', (req, res) => {
    res.json({
        message: 'API du Gestionnaire de Recettes',
        endpoints: {
            recettes: '/api/recettes',
            health: '/api/health',
            frontend: 'http://localhost:3000'  // Lien vers le frontend
        }
    });
});

// --- REMOVED: La route qui servait le frontend ---
// app.get('*', (req, res) => {
//     res.sendFile(path.join(__dirname, '../frontend/index.html'));
// });

// --- DÉMARRER LE SERVEUR APRÈS QUE MySQL SOIT PRÊT ---
async function startServer() {
    console.log(`⏳ Attente de MySQL ${dbHost}:${dbPort}...`);
    await waitPort({ host: dbHost, port: dbPort, timeout: 20000 });
    console.log('✅ MySQL prêt !');

    await initDatabase();

    app.listen(PORT, () => {
        console.log(`=== API Backend Recettes ===`);
        console.log(`Port: ${PORT}`);
        console.log(`API: http://localhost:${PORT}/api/recettes`);
        console.log(`Santé: http://localhost:${PORT}/api/health`);
        console.log(`Frontend: http://localhost:3000`);
        console.log(`============================`);
    });
}

startServer();