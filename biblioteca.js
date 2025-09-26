

const { Sequelize, DataTypes } = require('sequelize');

//Esto es nuestras credenciales de mysql 
const sequelize = new Sequelize('biblioteca', 'root', '12345', {
  host: 'localhost',
  dialect: 'mysql',
  logging: console.log
});

// Los modelos que creamos 
const Autor = sequelize.define('Autor', {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  nombre: { type: DataTypes.STRING(100), allowNull: false },
  // Aqui se cumple requeriemiento de la tarea , el cual fue modifica modelo (ej. agregar biografia a Autor).
  biografia: { type: DataTypes.TEXT, allowNull: true }
}, {
  tableName: 'autores',
  timestamps: true
});

const Editorial = sequelize.define('Editorial', {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  nombre: { type: DataTypes.STRING(120), allowNull: false, unique: true },
  pais: { type: DataTypes.STRING(80), allowNull: true }
}, {
  tableName: 'editoriales',
  timestamps: true
});

const Libro = sequelize.define('Libro', {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  titulo: { type: DataTypes.STRING(200), allowNull: false },
  anioPublicacion: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: true },
  paginas: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true }
}, {
  tableName: 'libros',
  timestamps: true,
  indexes: [{ fields: ['titulo'] }]
});

// Aqui ponemos nuestras relaciones 
Autor.hasMany(Libro, { foreignKey: { name: 'autorId', allowNull: false }, as: 'libros' });
Libro.belongsTo(Autor, { foreignKey: { name: 'autorId', allowNull: false }, as: 'autor' });

Editorial.hasMany(Libro, { foreignKey: { name: 'editorialId', allowNull: false }, as: 'libros' });
Libro.belongsTo(Editorial, { foreignKey: { name: 'editorialId', allowNull: false }, as: 'editorial' });

// Nuestra conexion 
(async () => {
  try {
    await sequelize.authenticate();
    console.log('La conexion esta hecha  ');

    // Agregamos biografia es caso de que no exista 
    await sequelize.sync({ alter: true });
    console.log('Esquema sincronizado con alter:true');

    
    // Aqui creamos nuestros libros 
    const [gabo] = await Autor.findOrCreate({
      where: { nombre: 'Gabriel Garcia Marquez' },
      defaults: { biografia: 'Autor colombiano, Nobel 1982.' }
    });

    const [tolkien] = await Autor.findOrCreate({
      where: { nombre: 'J.R.R. Tolkien' },
      defaults: { biografia: 'Filologo y escritor britanico.' }
    });

    const [planeta] = await Editorial.findOrCreate({
      where: { nombre: 'Editorial Planeta' },
      defaults: { pais: 'España' }
    });

    const [penguin] = await Editorial.findOrCreate({
      where: { nombre: 'Penguin Random House' },
      defaults: { pais: 'EE.UU.' }
    });

    await Libro.findOrCreate({
      where: { titulo: 'Cien años de soledad' },
      defaults: {
        anioPublicacion: 1967, paginas: 471,
        autorId: gabo.id, editorialId: planeta.id
      }
    });

    await Libro.findOrCreate({
      where: { titulo: 'El Hobbit' },
      defaults: {
        anioPublicacion: 1937, paginas: 310,
        autorId: tolkien.id, editorialId: penguin.id
      }
    });

    
    // ─────────────────────────────
    const librosConTodo = await Libro.findAll({
      include: [
        { model: Autor, as: 'autor', attributes: ['id', 'nombre', 'biografia'] },
        { model: Editorial, as: 'editorial', attributes: ['id', 'nombre'] }
      ],
      order: [['id', 'ASC']]
    });
    console.log(' Libros + Autor + Editorial:\n', JSON.stringify(librosConTodo, null, 2));

   
    // Creaaos el libro 
    const nuevo = await Libro.create({
      titulo: 'Libro Temporal',
      anioPublicacion: 2024,
      paginas: 123,
      autorId: gabo.id,
      editorialId: planeta.id
    });
    console.log(' Creado:', nuevo.titulo);

    // La lectura leida
    const librosDeTolkien = await Libro.findAll({
      include: [{ model: Autor, as: 'autor', where: { nombre: 'J.R.R. Tolkien' }, attributes: [] }]
    });
    console.log(' Libros de Tolkien:', librosDeTolkien.map(l => l.titulo));

    // Hacemos un update
    await nuevo.update({ paginas: 150 });
    console.log('Actualizado "Libro Temporal" -> páginas = 150');

    // Eliminar 
    await nuevo.destroy();
    console.log(' Eliminado libro');


    
    // actualizamos la bio
    await gabo.update({
      biografia: 'Autor colombiano (1927–2014), Nobel de Literatura 1982.'
    });
    console.log('Biografía de Gabo actualizada');

  } catch (err) {
    console.error(' Error:', err);
  } finally {
    await sequelize.close();
    console.log(' Conexión cerrada.');
  }
})();
