/** Clone the server-rendered BrandLogo, keeping assets and accessibility in one component. */
export function initializeBrandLogoFallbacks() {
  const markMissing = (image:HTMLImageElement) => { const logo=image.closest<HTMLElement>('[data-brand-logo]');if(logo)logo.dataset.logoState='missing'; };
  document.addEventListener('error', event => {
    if(event.target instanceof HTMLImageElement && event.target.hasAttribute('data-brand-image'))markMissing(event.target);
  },true);
  document.querySelectorAll<HTMLImageElement>('img[data-brand-image]').forEach(image=>{if(image.complete&&!image.naturalWidth)markMissing(image);});
}
export function cloneBrandLogo(providerSlug: string, size?: 'default' | 'card' | 'compact' | 'profile'): DocumentFragment {
  const template = document.querySelector<HTMLTemplateElement>(`template[data-brand-template="${CSS.escape(providerSlug)}"]`) ?? document.querySelector<HTMLTemplateElement>('template[data-brand-template="fallback"]');
  const clone=template?.content.cloneNode(true) as DocumentFragment ?? document.createDocumentFragment();
  if(size)clone.querySelector<HTMLElement>('[data-brand-logo]')?.setAttribute('data-logo-size',size);
  return clone;
}
