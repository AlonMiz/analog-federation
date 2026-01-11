declare module 'remoteNg/element' {
  export function registerElement(): Promise<void>;
  export default registerElement;
}

declare module 'remoteReact/mount' {
  export function mount(
    el: HTMLElement,
    props?: { title?: string },
  ): () => void;
  export default mount;
}
