import styles from './app.module.css';

interface AppProps {
  title?: string;
}

export function App({ title = 'remote-react' }: AppProps) {
  return (
    <div className={styles['container']}>
      <h1>React Remote Widget</h1>
      <p>Title: {title}</p>
      <p>This component is loaded from the React remote via Module Federation!</p>
    </div>
  );
}

export default App;
