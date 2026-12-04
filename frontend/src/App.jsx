import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Welcome from './components/Welcome/Welcome';
import Login from './components/Login/Login';
import Cadastro from './components/Cadastro/Cadastro';
import Perfil from './components/Perfil/Perfil';
import Home from './components/Home/Home';
import Gestao from './components/Gestao/Gestao';
import NaoEncontrada from './components/NaoEncontrada/NaoEncontrada';
import RotaProtegida, { RotaPublica } from './components/RotaProtegida';
import './App.css';

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/login" element={<RotaPublica><Login /></RotaPublica>} />
        <Route path="/cadastro" element={<RotaPublica><Cadastro /></RotaPublica>} />
        <Route path="/home" element={<RotaProtegida><Home modo="calendario" /></RotaProtegida>} />
        <Route path="/agenda" element={<RotaProtegida><Home modo="agenda" /></RotaProtegida>} />
        <Route path="/perfil" element={<RotaProtegida><Perfil /></RotaProtegida>} />
        <Route path="/gestao" element={<RotaProtegida><Gestao /></RotaProtegida>} />
        <Route path="*" element={<NaoEncontrada />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
