// Configuration
const API_URL = 'http://localhost:3000/api/recettes';
let recipes = [];

// Éléments DOM
const recipesList = document.getElementById('recipes-list');
const addForm = document.getElementById('add-recipe-form');
const editForm = document.getElementById('edit-recipe-form');
const editModal = document.getElementById('edit-modal');
const closeModal = document.querySelector('.close-modal');
const imageInput = document.getElementById('recipe-image');
const imagePreview = document.getElementById('image-preview');

// Images par défaut par catégorie
const defaultImages = {
    'Plat principal': 'assets/images/pates.png',
    'Entrée': 'assets/images/salade.png',
    'Dessert': 'assets/images/creme.png',
    'Apéritif': 'https://images.unsplash.com/photo-1576867757603-05b134ebc379?w=400&h=300&fit=crop',
    'Boisson': 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=400&h=300&fit=crop'
};

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    loadRecipes();
    setupEventListeners();
});

// Configuration des événements
function setupEventListeners() {
    // Formulaire d'ajout
    addForm.addEventListener('submit', handleAddRecipe);
    
    // Formulaire de modification
    editForm.addEventListener('submit', handleEditRecipe);
    
    // Fermer modal
    closeModal.addEventListener('click', () => {
        editModal.style.display = 'none';
    });
    
    // Fermer modal en cliquant à l'extérieur
    window.addEventListener('click', (e) => {
        if (e.target === editModal) {
            editModal.style.display = 'none';
        }
    });
    
    // Aperçu image
    imageInput.addEventListener('input', updateImagePreview);
}

// Charger les recettes
async function loadRecipes() {
    try {
        recipesList.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i><p>Chargement des recettes...</p></div>';
        
        const response = await fetch(API_URL);
        const data = await response.json();
        
        if (data.success) {
            recipes = data.data;
            displayRecipes();
        } else {
            throw new Error(data.message || 'Erreur de chargement');
        }
    } catch (error) {
        console.error('Erreur:', error);
        recipesList.innerHTML = '<div class="message error">Erreur de connexion au serveur. Vérifiez que le backend est démarré.</div>';
        
        // Fallback : données locales
        recipes = getLocalRecipes();
        displayRecipes();
    }
}

// Afficher les recettes
function displayRecipes() {
    recipesList.innerHTML = '';
    
    if (recipes.length === 0) {
        recipesList.innerHTML = '<div class="message">Aucune recette disponible. Ajoutez-en une !</div>';
        return;
    }
    
    recipes.forEach(recipe => {
        const recipeCard = createRecipeCard(recipe);
        recipesList.appendChild(recipeCard);
    });
}

// Créer une carte de recette
function createRecipeCard(recipe) {
    const card = document.createElement('div');
    card.className = 'recipe-card';
    card.dataset.id = recipe.id;
    
    const imageUrl = recipe.image || defaultImages[recipe.categorie] || defaultImages['Plat principal'];
    const shortDescription = recipe.ingredients.split(',').slice(0, 2).join(', ') + '...';
    
    card.innerHTML = `
        <img src="${imageUrl}" alt="${recipe.nom}" class="recipe-image" 
             onerror="this.src='${defaultImages[recipe.categorie] || defaultImages['Plat principal']}'">
        <div class="recipe-content">
            <h3 class="recipe-title">${recipe.nom}</h3>
            <p class="recipe-description">${shortDescription}</p>
            <span class="recipe-category">${recipe.categorie}</span>
            <div class="recipe-actions">
                <button class="btn-edit" onclick="openEditModal(${recipe.id})">
                    <i class="fas fa-edit"></i> Modifier
                </button>
                <button class="btn-delete" onclick="deleteRecipe(${recipe.id})">
                    <i class="fas fa-trash-alt"></i> Supprimer
                </button>
            </div>
        </div>
    `;
    
    return card;
}

// Ajouter une recette
async function handleAddRecipe(e) {
    e.preventDefault();
    
    const name = document.getElementById('recipe-name').value.trim();
    const category = document.getElementById('recipe-category').value;
    const image = document.getElementById('recipe-image').value.trim();
    const ingredients = document.getElementById('recipe-ingredients').value.trim();
    const steps = document.getElementById('recipe-steps').value.trim();
    
    if (!name || !ingredients || !steps) {
        showMessage('Veuillez remplir tous les champs obligatoires', 'error');
        return;
    }
    
    const recipeData = {
        nom: name,
        categorie: category,
        image: image || '',
        ingredients: ingredients,
        etapes: steps
    };
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(recipeData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('Recette ajoutée avec succès !', 'success');
            addForm.reset();
            imagePreview.classList.remove('active');
            loadRecipes();
        } else {
            throw new Error(data.message || 'Erreur lors de l\'ajout');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showMessage('Erreur lors de l\'ajout de la recette', 'error');
        
        // Fallback local
        addRecipeLocal(recipeData);
    }
}

// Ouvrir modal de modification
async function openEditModal(id) {
    const recipe = recipes.find(r => r.id == id);
    
    if (!recipe) return;
    
    document.getElementById('edit-recipe-id').value = recipe.id;
    document.getElementById('edit-recipe-name').value = recipe.nom;
    document.getElementById('edit-recipe-category').value = recipe.categorie;
    document.getElementById('edit-recipe-ingredients').value = recipe.ingredients;
    document.getElementById('edit-recipe-steps').value = recipe.etapes;
    
    editModal.style.display = 'flex';
}

// Modifier une recette
async function handleEditRecipe(e) {
    e.preventDefault();
    
    const id = document.getElementById('edit-recipe-id').value;
    const name = document.getElementById('edit-recipe-name').value.trim();
    const category = document.getElementById('edit-recipe-category').value;
    const ingredients = document.getElementById('edit-recipe-ingredients').value.trim();
    const steps = document.getElementById('edit-recipe-steps').value.trim();
    
    if (!name || !ingredients || !steps) {
        showMessage('Veuillez remplir tous les champs obligatoires', 'error');
        return;
    }
    
    const recipeData = {
        nom: name,
        categorie: category,
        ingredients: ingredients,
        etapes: steps
    };
    
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(recipeData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('Recette modifiée avec succès !', 'success');
            editModal.style.display = 'none';
            loadRecipes();
        } else {
            throw new Error(data.message || 'Erreur lors de la modification');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showMessage('Erreur lors de la modification', 'error');
        
        // Fallback local
        editRecipeLocal(id, recipeData);
    }
}

// Supprimer une recette
async function deleteRecipe(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette recette ?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showMessage('Recette supprimée avec succès !', 'success');
            loadRecipes();
        } else {
            throw new Error(data.message || 'Erreur lors de la suppression');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showMessage('Erreur lors de la suppression', 'error');
        
        // Fallback local
        deleteRecipeLocal(id);
    }
}

// Mettre à jour l'aperçu de l'image
function updateImagePreview() {
    const url = imageInput.value.trim();
    
    if (url) {
        imagePreview.src = url;
        imagePreview.classList.add('active');
        
        // Vérifier si l'image existe
        imagePreview.onerror = () => {
            imagePreview.src = '';
            imagePreview.classList.remove('active');
        };
    } else {
        imagePreview.src = '';
        imagePreview.classList.remove('active');
    }
}

// Afficher un message
function showMessage(text, type) {
    // Supprimer les anciens messages
    const oldMessages = document.querySelectorAll('.message');
    oldMessages.forEach(msg => msg.remove());
    
    // Créer le nouveau message
    const message = document.createElement('div');
    message.className = `message ${type}`;
    message.textContent = text;
    
    // Ajouter au début de la section recettes
    const recipesSection = document.querySelector('.recipes-section');
    recipesSection.insertBefore(message, recipesSection.firstChild);
    
    // Supprimer après 5 secondes
    setTimeout(() => {
        message.remove();
    }, 5000);
}

// Fonctions de fallback local
function getLocalRecipes() {
    const local = localStorage.getItem('recettes');
    return local ? JSON.parse(local) : [
        {
            id: 1,
            nom: "Pâtes à la bolognaise",
            description: "Des pâtes avec une sauce tomate à la viande",
            categorie: "Plat principal",
            image: defaultImages['Plat principal'],
            ingredients: "Pâtes, viande hachée, oignon, tomates, carotte, céleri, vin rouge, herbes de Provence",
            etapes: "1. Faire revenir l'oignon, la carotte et le céleri. 2. Ajouter la viande et la faire dorer. 3. Incorporer les tomates et le vin. 4. Laisser mijoter 2 heures. 5. Servir avec des pâtes al dente."
        },
        {
            id: 2,
            nom: "Salade César",
            description: "Une salade avec de la laitue, du poulet grillé et du parmesan",
            categorie: "Entrée",
            image: defaultImages['Entrée'],
            ingredients: "Laitue romaine, poulet grillé, parmesan, croûtons, sauce César",
            etapes: "1. Laver et couper la laitue. 2. Griller le poulet et le couper en lamelles. 3. Préparer la sauce César. 4. Mélanger tous les ingrédients. 5. Saupoudrer de parmesan et ajouter les croûtons."
        },
        {
            id: 3,
            nom: "Crème brûlée",
            description: "Une crème aux œufs à la vanille avec une croûte de sucre caramélisé",
            categorie: "Dessert",
            image: defaultImages['Dessert'],
            ingredients: "Crème fraîche, jaunes d'œufs, sucre, vanille",
            etapes: "1. Porter la crème à ébullition avec la vanille. 2. Battre les jaunes d'œufs avec le sucre. 3. Verser la crème chaude sur les œufs tout en remuant. 4. Verser dans des ramequins et cuire au bain-marie. 5. Saupoudrer de sucre et caraméliser au chalumeau."
        },
        {
            id: 4,
            nom: "Tarte aux pommes",
            description: "Une tarte avec des pommes, cannelle et pâte sablée",
            categorie: "Dessert",
            image: defaultImages['Dessert'],
            ingredients: "Pâte sablée, pommes, sucre, cannelle, beurre",
            etapes: "1. Étaler la pâte dans un moule à tarte. 2. Éplucher et couper les pommes en tranches. 3. Disposer les pommes sur la pâte. 4. Saupoudrer de sucre et de cannelle. 5. Cuire au four à 180°C pendant 30-35 minutes."
        }
    ];
}

function addRecipeLocal(recipeData) {
    const localRecipes = getLocalRecipes();
    const newId = localRecipes.length > 0 ? Math.max(...localRecipes.map(r => r.id)) + 1 : 1;
    
    const newRecipe = {
        id: newId,
        nom: recipeData.nom,
        description: recipeData.ingredients.split(',').slice(0, 2).join(', ') + '...',
        categorie: recipeData.categorie,
        image: recipeData.image || defaultImages[recipeData.categorie] || defaultImages['Plat principal'],
        ingredients: recipeData.ingredients,
        etapes: recipeData.etapes
    };
    
    localRecipes.push(newRecipe);
    localStorage.setItem('recettes', JSON.stringify(localRecipes));
    
    showMessage('Recette ajoutée (mode local)', 'success');
    loadRecipes();
}

function editRecipeLocal(id, recipeData) {
    const localRecipes = getLocalRecipes();
    const index = localRecipes.findIndex(r => r.id == id);
    
    if (index !== -1) {
        localRecipes[index].nom = recipeData.nom;
        localRecipes[index].categorie = recipeData.categorie;
        localRecipes[index].ingredients = recipeData.ingredients;
        localRecipes[index].etapes = recipeData.etapes;
        localRecipes[index].description = recipeData.ingredients.split(',').slice(0, 2).join(', ') + '...';
        
        localStorage.setItem('recettes', JSON.stringify(localRecipes));
        showMessage('Recette modifiée (mode local)', 'success');
        loadRecipes();
    }
}

function deleteRecipeLocal(id) {
    let localRecipes = getLocalRecipes();
    localRecipes = localRecipes.filter(r => r.id != id);
    localStorage.setItem('recettes', JSON.stringify(localRecipes));
    
    showMessage('Recette supprimée (mode local)', 'success');
    loadRecipes();
}

// Exposer les fonctions globalement
window.openEditModal = openEditModal;
window.deleteRecipe = deleteRecipe;