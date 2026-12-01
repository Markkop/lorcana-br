import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import './index.css'
import { Layout } from './components/Layout'
import { MotionConfig } from 'motion/react'
import { CardModalProvider } from './components/CardView'
import Home from './pages/Home'

const Tutorial = lazy(() => import('./tutorial/Tutorial'))
const Rules = lazy(() => import('./pages/Rules'))
const Inks = lazy(() => import('./pages/Inks'))
const Keywords = lazy(() => import('./pages/Keywords'))
const Cards = lazy(() => import('./pages/Cards'))
const Products = lazy(() => import('./pages/Products'))
const Glossary = lazy(() => import('./pages/Glossary'))
const NotFound = lazy(() => import('./pages/NotFound'))

const Loading = () => <p className="mx-auto max-w-6xl px-4 py-20 text-ink-3 sm:px-6">Carregando…</p>

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
    <BrowserRouter>
      <CardModalProvider>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/aprender" element={<Tutorial />} />
            <Route path="/aprender/*" element={<Navigate to="/aprender" replace />} />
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
    </MotionConfig>
  </StrictMode>,
)
