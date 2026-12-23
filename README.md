# Etiquetas Loja 01

Conferência de etiquetas de prateleira pelo celular: lê o código de barras, mostra o preço do sistema e monta a lista de etiquetas para imprimir.

## Colocar no ar com o GitHub Pages

1. Em github.com, crie um repositório chamado `etiquetas-loja01`. No plano gratuito ele precisa ser **público**.
2. Abra **Add file > Upload files**, arraste todos os arquivos desta pasta e confirme em **Commit changes**.
3. Em **Settings > Pages**, escolha **Deploy from a branch**, a branch **main** e a pasta **/ (root)**, e salve.
4. Em alguns minutos o endereço aparece nessa mesma tela, no formato `https://SEU-USUARIO.github.io/etiquetas-loja01/`.
5. Abra o endereço no Chrome ou no Safari do celular e permita o uso da câmera.

## O que fica público

Quem tiver o endereço vê os produtos, os preços de venda, a ordem dos mais vendidos e o resultado da conferência de 22 e 23/12. Custo e margem não estão aqui.
As marcações novas, com a lista da loja ligada, só aparecem para quem tem a senha.
A página pede aos buscadores para não aparecer nas pesquisas, mas isso não é uma senha.

## Uma lista só para todos os aparelhos

As marcações (certa, pedida, impressa) ficam em um banco do Firebase, no plano gratuito. O que um aparelho marca aparece nos outros na hora.
Cada aparelho entra uma vez com a senha da loja. Sem internet, a marcação espera no aparelho e sobe quando a conexão volta.

O banco já está ligado, no projeto `etiquetas-loja01` do Firebase. Como foi montado:

1. **Realtime Database** nos Estados Unidos, com as regras de `regras-firebase.json`: só o usuário `loja01@etiquetas.app` lê e grava.
2. **Authentication** com **E-mail/senha** ativado e a criação de contas por estranhos desligada.
3. `config.js` com `apiKey` e `databaseURL` do app da Web registrado no projeto.

Para trocar a senha, apague o usuário no Authentication e crie de novo com o mesmo e-mail.
Com o `config.js` vazio, cada aparelho guarda a própria lista e não enxerga a dos outros.

## Atualizar os preços

1. Na página, abra **Andamento > Atualizar os preços** e escolha o CSV exportado do sistema.
2. Toque em **Usar estes preços**. Com a lista da loja ligada, todos os aparelhos recebem os preços novos.
3. Sem a lista ligada, toque em **Baixar produtos.csv** e envie o arquivo ao GitHub no lugar do antigo.

Não envie o CSV original do sistema para o GitHub: ele traz as quantidades vendidas e os preços da Loja 02.

## Arquivos

- `index.html` e `app.js`: a página
- `config.js`: ligação com o banco da lista única
- `regras-firebase.json`: regras de acesso do banco
- `leitor.js`: leitor próprio, que entende as etiquetas com o código cortado na borda
- `produtos.csv`: produtos e preços; a data fica no fim da primeira linha
- `conferidos.csv`: o que já foi conferido em 22 e 23/12/2026
