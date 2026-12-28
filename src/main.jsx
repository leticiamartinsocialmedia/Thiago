import { createRoot } from 'react-dom/client'
import '@fontsource-variable/figtree/wght.css'
import './style.css'
import { Provider } from './store.jsx'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(<Provider><App /></Provider>)
