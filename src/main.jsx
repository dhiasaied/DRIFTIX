import { createRoot } from 'react-dom/client';
import '@fontsource/londrina-solid/400.css';
import '@fontsource/londrina-solid/900.css';
import '@fontsource/patrick-hand/400.css';
import './styles/base.css';
import './styles/landing.css';
import './styles/race.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);
