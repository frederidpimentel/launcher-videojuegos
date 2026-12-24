/* REAL: hay juegos de Steam en este PC. Si no los hay (o con --demo) se usan los datos de ejemplo de la Beta 1. */
let REAL = false, DISCO = null, VERSION = '';
/* Hasta que no se carga el estado guardado no se escribe nada, para no pisarlo */
let abierto = false;
