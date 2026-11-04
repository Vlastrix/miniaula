export function mergePaths(...documents) {
  const paths = {};
  for (const document of documents) {
    for (const [path, operations] of Object.entries(document)) {
      // Varios dominios pueden documentar distintos métodos de una misma ruta.
      paths[path] = { ...paths[path], ...operations };
    }
  }
  return paths;
}
