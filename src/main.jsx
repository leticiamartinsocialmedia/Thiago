import { createRoot } from 'react-dom/client'
import '@fontsource-variable/figtree/wght.css'
import './style.css'
import './mobile.css'
import './clean.css'
import Gate from './auth.jsx'

createRoot(document.getElementById('root')).render(<><Gate /><footer className="credit">feito com amor, por Let {'<3'}</footer></>)
