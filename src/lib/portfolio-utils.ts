export function whatsappHref(num: string) {
  return `https://wa.me/${num.replace(/\D/g, "")}`;
}
