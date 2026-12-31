# Café em Família | Gestão de padaria

Como evitar que dois atendentes vendam o último croissant? O **Café em Família** reserva as unidades quando o pedido entra e só dá baixa no estoque quando o cliente recebe a compra. O painel acompanha a operação do balcão e mostra quanto foi efetivamente entregue no dia.

Projeto acadêmico de **Odenir Soares** · Sistemas de Informação, UNINASSAU · [GitHub](https://github.com/odenirs) · [LinkedIn](https://www.linkedin.com/in/odenir-soares-b147b4289/)

[**Abrir a demonstração interativa**](https://cafeemfamilia.vercel.app/) · Dados fictícios, sem cadastro.

![Painel com faturamento por período, produtos mais vendidos e pedidos recentes](docs/painel.png)

[Catálogo](docs/catalogo.png) · [Novo pedido](docs/pedido.png) · [Quadro de produção](docs/producao.png) · [Versão para celular](docs/celular.png)

## Experimente em um minuto

A demonstração abre com 60 dias de dados fictícios. Cada visitante recebe uma cópia independente. Para recomeçar, use **Modo demonstração → Reiniciar demonstração**.

1. No painel, veja o faturamento de hoje. Em **Novo pedido**, informe um nome fictício e adicione dois croissants de R$ 9,50.
2. Abra **Estoque**. A reserva reduz o saldo disponível de croissants em duas unidades. O saldo físico permanece o mesmo.
3. Em **Pedidos → Produção**, abra o pedido e avance de **Recebido** até **Pronto**. Confirme a entrega.
4. Confira o acréscimo de **R$ 19,00** no painel e a saída de duas unidades em **Estoque → Histórico**. O pedido entregue fica bloqueado para novas baixas.
5. Em **Relatórios**, compare os últimos 7, 14 ou 30 dias com o período anterior. Exporte o CSV para analisar as vendas no Excel ou Power BI.

## Decisões de implementação

| Problema | Solução |
| --- | --- |
| Duas compras disputam a última unidade | O SQLite reserva a escrita com `BEGIN IMMEDIATE` antes de verificar o saldo. O segundo pedido é reavaliado após o primeiro. |
| Um item está indisponível na entrega | Uma transação inclui todas as baixas, o histórico e a troca de status. Se uma baixa falhar, o pedido continua pronto e nenhum item sai. |
| Um produto muda de preço | O servidor verifica o preço e salva o valor unitário no pedido. Os totais usam centavos inteiros. |
| O pedido atravessa a meia-noite | Recebimentos usam a data de criação. Entregas e receita usam a data de entrega, no horário de Recife. |
| Alguém cancela uma encomenda | O sistema libera a reserva sem lançar uma saída. Pedidos cancelados e entregues são definitivos. |

**Indicadores.** O ticket médio divide o faturamento pelas entregas. O painel compara o movimento acumulado de hoje com o dia anterior completo. O ranking soma as unidades entregues no período selecionado. O alerta aparece quando o saldo físico menos as reservas é menor ou igual ao estoque mínimo.

## Arquitetura

- [app.py](app.py) conecta o componente React ao Streamlit, seleciona o banco e processa as ações da sessão.
- [padaria/loja.py](padaria/loja.py) concentra a validação no servidor, as consultas SQL, a migração e as transações.
- [padaria/demo.py](padaria/demo.py) gera o cenário fictício com produtos, clientes, itens e movimentações.
- [ui/](ui/) contém a interface em React e TypeScript, os gráficos SVG, o cálculo dos indicadores e a exportação CSV.
- [dist/](dist/) inclui o componente compilado, as imagens e a fonte Manrope. A aplicação funciona sem um servidor Node adicional.

## Executar

Use Python 3.11 ou posterior com suporte a `sqlite3.Connection.serialize` e `deserialize`. O ambiente local de teste usa Python 3.14.

```bash
python -m venv .venv
# Windows PowerShell
.venv\Scripts\Activate.ps1
# Linux ou macOS
# source .venv/bin/activate

python -m pip install -r requirements.txt
python -m streamlit run app.py --server.address 127.0.0.1
```

Acesse [localhost:8501](http://localhost:8501). No Windows, com as dependências instaladas, também é possível abrir [Abrir padaria.cmd](Abrir%20padaria.cmd).

### Dados persistentes

Sem a variável `PADARIA_DB`, o sistema usa um SQLite em memória por sessão. Recarregar a página reinicia a experiência. A demonstração aceita apenas dados de exemplo por convenção. Evite inserir contatos reais.

Para testar persistência em uma máquina local, defina um caminho antes de iniciar o servidor. No PowerShell, use `$env:PADARIA_DB = "padaria-local.db"`. Um novo banco começa vazio. Para testar a migração da primeira versão, use uma **cópia** do arquivo antigo. A rotina adiciona categoria, imagem e data de entrega. Nas vendas antigas, procura a última baixa vinculada ao pedido e usa a data de criação quando o registro está ausente.

O projeto foi dimensionado para demonstrações e bases pequenas. A interface recebe o conjunto completo de dados a cada atualização. Não há autenticação nem perfis de usuário. Mantenha o banco persistente restrito a um ambiente local confiável.

## Desenvolvimento e testes

```bash
python -m unittest discover -s tests -v
npm ci
npm run build
npm run test:ui
```

O primeiro comando executa os testes de domínio em bancos temporários. Para alterar a interface, use Node.js 22 ou 24. O build verifica os tipos e gera os arquivos de `dist/`. Para o teste de navegador, inicie a demonstração na porta 8517 com `python -m streamlit run app.py --server.port 8517 --server.address 127.0.0.1` ou configure `APP_URL`. O teste usa Playwright com o Chrome instalado e confere se a demonstração está ativa antes de criar registros.

## Demonstração na Vercel

A versão pública fica em [cafeemfamilia.vercel.app/](https://cafeemfamilia.vercel.app/). O mesmo componente React funciona com dois pontos de entrada. O Streamlit atende à execução local. Na Vercel, [web/demo.js](web/demo.js) chama a [função Python](api/cafe.py), que executa as regras da padaria em SQLite na memória.

Cada aba mantém as ações da sua sessão e as envia à função em cada alteração. O servidor valida e reaplica as ações sobre a base fictícia. Nenhum arquivo de banco do visitante é carregado. O limite é de 120 operações por sessão ou 128 KiB por requisição. Recarregue a página para começar novamente. Use apenas nomes e telefones fictícios.

O projeto `cafeemfamilia` tem publicação independente. O arquivo [vercel.json](vercel.json) define o comando de build e o diretório de saída. Para publicar pela CLI, use `vercel link --project cafeemfamilia` na primeira configuração e `vercel deploy --prod` após validar as mudanças. O portfólio aponta para a demonstração e redireciona os antigos links de `/padaria/`.

### Créditos

A interface usa ícones Lucide e a fonte [Manrope](ui/assets/Manrope-LICENSE.txt). A ilustração da loja e as imagens dos produtos foram geradas com IA para esta demonstração.
