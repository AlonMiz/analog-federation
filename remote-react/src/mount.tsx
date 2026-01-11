import { StrictMode } from 'react';
import * as ReactDOM from 'react-dom/client';
import App from './app/app';

interface MountProps {
  title?: string;
}

let root: ReactDOM.Root | null = null;

export function mount(el: HTMLElement, props?: MountProps): () => void {
  // Create a wrapper component that passes props
  const WrappedApp = () => (
    <StrictMode>
      <App {...props} />
    </StrictMode>
  );

  root = ReactDOM.createRoot(el);
  root.render(<WrappedApp />);

  // Return cleanup function
  return () => {
    if (root) {
      root.unmount();
      root = null;
    }
  };
}

export default mount;