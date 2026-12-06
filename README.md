# McMiguel

O McMiguel é um simulador de caixa de lanchonete inspirado nos totens do McDonald’s. Na mesma página, você pode montar um pedido, simular o pagamento e acompanhar as vendas. O cardápio começa com Big Mac, batata frita, refrigerante e um brinquedo do McLanche Feliz. O painel **Gerenciar** permite adaptar o catálogo e consultar o histórico.

## Como executar

1. Baixe ou clone o projeto, mantendo a estrutura de pastas.
2. Abra o arquivo [index.html](index.html) em um navegador moderno.

O projeto usa HTML, CSS e JavaScript e funciona diretamente a partir do arquivo, sem instalação de dependências ou servidor. As imagens incluídas e a biblioteca de QR Code são carregadas localmente. Fotos cadastradas por URL dependem da disponibilidade do endereço informado.

## Como montar um pedido

1. Use **+** e **−** no cardápio para ajustar as quantidades.
2. Confira os itens e o total em **Seu pedido**. Use **Limpar** para esvaziar o pedido.
3. Escolha **Pix**, **Crédito** ou **Débito** e clique em **Finalizar pedido**.
4. Confirme o pagamento conforme a opção escolhida. Use **Voltar ao pedido** para sair da janela de pagamento e ajustar o pedido.
5. Após confirmar, clique em **Novo pedido** ou aguarde a tela de sucesso fechar para iniciar o próximo atendimento.

### Pagamento simulado

| Forma | Como funciona |
| --- | --- |
| Pix | Exibe um QR Code de demonstração com validade de cinco minutos. Clique em **Confirmar recebimento** antes de o prazo acabar. |
| Crédito e débito | A janela orienta o uso da maquininha. Clique em **Confirmar pagamento** para registrar a venda simulada. |

Quando o Pix expira, a tela mostra **Falha ao receber o pagamento**. Clique em **Gerar novo QR Code** para tentar novamente com o mesmo pedido e um novo prazo de cinco minutos. O QR Code contém dados de demonstração e a confirmação é manual para todos os métodos.

## Painel Gerenciar

Clique em **Gerenciar**, no canto superior direito, para abrir o painel.

### Acompanhar as vendas

- **Resumo de vendas** exibe faturamento total, quantidade de pedidos pagos e ticket médio.
- **Gráficos** mostram o faturamento por forma de pagamento e a quantidade de pedidos por dia nos últimos sete dias.
- **Pedidos confirmados** lista as vendas com número, data, forma de pagamento e total. Abra um pedido para ver os itens, as quantidades e os subtotais. Os valores do histórico refletem os preços praticados na venda.

### Gerenciar o cardápio

1. Em **Novo item**, preencha **Nome** e **Preço (R$)**, por exemplo `12,90`. A descrição é opcional.
2. Para adicionar uma foto, informe uma URL que comece com `https://` ou `http://`, ou selecione um arquivo de imagem do dispositivo.
3. Clique em **Salvar item**. Os novos itens entram ativos e aparecem imediatamente no cardápio.
4. Use **Editar** para atualizar os dados de um item. Use **Desativar** para ocultá-lo do cardápio e **Ativar** para exibi-lo novamente.

Para definir a imagem dos itens sem foto, coloque `default.png` na raiz, ao lado de `index.html`. O formulário também oferece a opção **Usar imagem padrão** para substituir uma foto já cadastrada. O sistema exibe o logotipo quando precisa da imagem padrão e o arquivo está ausente.

## Onde os dados ficam

O catálogo e os pedidos confirmados são gravados no `localStorage` do navegador, na chave `mcmiguel-v1`. Os dados permanecem após recarregar a página. Cada navegador e perfil mantém seus próprios dados. Limpar o armazenamento do site no navegador retorna o projeto ao catálogo inicial e ao histórico vazio.

O painel é acessível pelo cabeçalho e funciona sem login. A aplicação inteira roda no navegador, com confirmação manual de pagamentos. O faturamento do painel representa as vendas confirmadas na simulação.

## Estrutura do projeto

```text
mcmiguel/
├── index.html                 Página, carrinho e janelas do aplicativo
├── README.md                  Documentação do projeto
├── assets/
│   ├── icons/                  Logotipo, ícones de pagamento e favicon
│   └── images/                 Imagens do banner e dos produtos iniciais
├── scripts/
│   └── app.js                  Catálogo, pedidos, pagamentos e painel
├── styles/
│   └── style.css               Estilos e layout responsivo
└── vendor/
    └── qrcode/
        ├── qrcode.js           Biblioteca local para gerar QR Codes
        └── qrcode-LICENSE.txt  Licença da biblioteca
```

O catálogo inicial está em `initialCatalog`, em [scripts/app.js](scripts/app.js). Ele é usado quando ainda não há um catálogo gravado no navegador. O código armazena preços em centavos e formata valores em reais com a localidade `pt-BR`. A geração dos QR Codes usa a biblioteca `qrcode-generator`, distribuída com sua [licença MIT](vendor/qrcode/qrcode-LICENSE.txt).
