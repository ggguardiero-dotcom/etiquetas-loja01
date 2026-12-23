# Etiquetas Loja 01

Conferência de etiquetas de prateleira pelo celular: lê o código de barras, mostra o preço do sistema e monta a lista de etiquetas para imprimir.

## Colocar no ar com o GitHub Pages

1. Em github.com, crie um repositório chamado `etiquetas-loja01`. No plano gratuito ele precisa ser **público**.
2. Abra **Add file > Upload files**, arraste todos os arquivos desta pasta e confirme em **Commit changes**.
3. Em **Settings > Pages**, escolha **Deploy from a branch**, a branch **main** e a pasta **/ (root)**, e salve.
4. Em alguns minutos o endereço aparece nessa mesma tela, no formato `https://SEU-USUARIO.github.io/etiquetas-loja01/`.
5. Abra o endereço no Chrome ou no Safari do celular e permita o uso da câmera.

## O que fica público

Quem tiver o endereço vê os produtos, os preços de venda e a ordem dos mais vendidos. Custo e margem não estão aqui.
A página pede aos buscadores para não aparecer nas pesquisas, mas isso não é uma senha.

## Onde ficam as marcações

As marcações (certa, pedida, impressa) ficam guardadas no navegador de cada aparelho. Um celular não enxerga o que o outro marcou.
Para passar a lista adiante, use **Imprimir > Enviar a lista**, **Copiar os códigos** ou **Baixar etiquetas em PDF**.

## Atualizar os preços

1. Na página, abra **Andamento > Atualizar os preços** e escolha o CSV exportado do sistema.
2. Toque em **Usar estes preços** e depois em **Baixar produtos.csv**.
3. No GitHub, envie esse `produtos.csv` no lugar do antigo (**Add file > Upload files**).

Não envie o CSV original do sistema para o GitHub: ele traz as quantidades vendidas e os preços da Loja 02.

## Arquivos

- `index.html` e `app.js`: a página
- `leitor.js`: leitor próprio, que entende as etiquetas com o código cortado na borda
- `produtos.csv`: produtos e preços; a data fica no fim da primeira linha
- `conferidos.csv`: o que já foi conferido em 22 e 23/12/2026
