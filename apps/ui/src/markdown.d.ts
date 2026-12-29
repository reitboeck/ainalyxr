/** Markdown files are bundled as text (the "loader" for ".md" in angular.json). */
declare module "*.md" {
  const text: string;
  export default text;
}
