import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import { Layout } from './components/Layout'
import { CardModalProvider } from './components/CardView'
import Home from './pages/Home'

const Learn = lazy(() => import('./lesson/Learn'))
const Tutorial = lazy(() => import('./tutorial/Tutorial'))
const Rules = lazy(() => import('./pages/Rules'))
const Inks = lazy(() => import('./pages/Inks'))
const Keywords = lazy(() => import('./pages/Keywords'))
const Cards = lazy(() => import('./pages/Cards'))
const Products = lazy(() => import('./pages/Products'))
const Glossary = lazy(() => import('./pages/Glossary'))
const NotFound = lazy(() => import('./pages/NotFound'))

const Loading = () => (
  <div className="grid min-h-[60vh] place-items-center">
    <div className="h-12 w-12 animate-spin rounded-full border-4 border-gold-300/20 border-t-gold-300" />
  </div>
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <CardModalProvider>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/aprender" element={<Tutorial />} />
            <Route path="/aprender/slides/:step?" element={<Learn />} />
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="regras" element={<Rules />} />
              <Route path="tintas" element={<Inks />} />
              <Route path="palavras-chave" element={<Keywords />} />
              <Route path="cartas" element={<Cards />} />
              <Route path="produtos/:slug?" element={<Products />} />
              <Route path="glossario" element={<Glossary />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </CardModalProvider>
    </BrowserRouter>
  </StrictMode>,
)
