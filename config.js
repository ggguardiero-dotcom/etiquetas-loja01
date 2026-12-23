// Ligação com a lista única da loja (Firebase Realtime Database).
// Cole aqui o bloco firebaseConfig que o Firebase mostra. Bastam apiKey e databaseURL.
// Esses valores são públicos: quem protege a lista é a senha da loja, junto com as regras do banco.
// Com os campos vazios, cada aparelho guarda a própria lista.
const firebaseConfig = {
  apiKey: 'AIzaSyDPPh2lb-m0xWr8zOLwm11Am8nnPizJO6M',
  databaseURL: 'https://etiquetas-loja01-default-rtdb.firebaseio.com'
};
window.CONFIG = { chave: firebaseConfig.apiKey, banco: firebaseConfig.databaseURL, email: 'loja01@etiquetas.app' };
