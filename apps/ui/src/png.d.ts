/** The Angular PNG loader embeds local images as data URLs. */
declare module "*.png" {
  const url: string;
  export default url;
}
