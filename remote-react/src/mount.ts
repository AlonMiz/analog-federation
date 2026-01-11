// Non-JSX mount file for Module Federation compatibility
import * as React from 'react';
import * as ReactDOM from 'react-dom/client';

interface MountProps {
  title?: string;
}

interface AppProps {
  title?: string;
}

// Simple React component without JSX
function App(props: AppProps): React.ReactElement {
  return React.createElement(
    'div',
    {
      style: {
        padding: '20px',
        backgroundColor: '#61dafb',
        borderRadius: '8px',
        color: '#282c34',
      },
    },
    React.createElement('h1', null, 'React Remote Widget'),
    React.createElement('p', null, `Title: ${props.title || 'remote-react'}`),
    React.createElement(
      'p',
      null,
      'This component is loaded from the React remote via Module Federation!',
    ),
  );
}

let root: ReactDOM.Root | null = null;

export function mount(el: HTMLElement, props?: MountProps): () => void {
  const element = React.createElement(
    React.StrictMode,
    null,
    React.createElement(App, props || {}),
  );

  root = ReactDOM.createRoot(el);
  root.render(element);

  // Return cleanup function
  return () => {
    if (root) {
      root.unmount();
      root = null;
    }
  };
}

export default mount;
