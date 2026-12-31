import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

from padaria.demo import exemplo
from padaria.loja import conectar, consultar, executar, inicializar

PRODUTO = dict(action="product", name="Pão de queijo", category="Salgados",
               price=450, stock=5, min=2)
PEDIDO = dict(action="order", name="Cliente", phone="81999990000",
              items=[dict(product=1, qty=3, price=450)])


def etapa(status):
    return dict(action="status", id=1, status=status)


class LojaTest(unittest.TestCase):
    def setUp(self):
        self.db = conectar()
        self.addCleanup(self.db.close)
        inicializar(self.db)
        executar(self.db, PRODUTO)

    def dados(self):
        return consultar(self.db)

    def test_reserva_cancelamento_e_reuso(self):
        executar(self.db, PEDIDO)
        with self.assertRaisesRegex(ValueError, "insuficiente"):
            executar(self.db, PEDIDO)
        produto = self.dados()["products"][0]
        self.assertEqual((produto["stock"], produto["reserved"]), (5, 3))
        executar(self.db, etapa("cancelado"))
        with self.assertRaises(ValueError):
            executar(self.db, etapa("em_producao"))
        self.assertEqual(self.dados()["products"][0]["reserved"], 0)
        self.assertEqual(len(self.dados()["moves"]), 1)
        executar(self.db, PEDIDO)
        self.assertEqual(len(self.dados()["customers"]), 1)

    def test_entrega_unica_preco_historico_e_virada_do_dia(self):
        executar(self.db, PEDIDO, "2026-05-01 23:58:00")
        executar(self.db, dict(PRODUTO, id=1, price=600))
        with self.assertRaises(ValueError):
            executar(self.db, etapa("entregue"))
        for status in ["em_producao", "pronto", "entregue"]:
            executar(self.db, etapa(status), "2026-05-02 00:10:00")
        for status in ["entregue", "cancelado", "recebido"]:
            with self.assertRaises(ValueError):
                executar(self.db, etapa(status))
        dados = self.dados()
        self.assertEqual(dados["orders"][0]["total"], 1350)
        self.assertEqual(dados["orders"][0]["delivered"], "2026-05-02 00:10:00")
        self.assertEqual(dados["products"][0]["stock"], 2)
        self.assertEqual(dados["products"][0]["reserved"], 0)
        self.assertEqual([m["qty"] for m in dados["moves"]], [-3, 5])

    def test_pedido_invalido_nao_cria_cliente(self):
        item = PEDIDO["items"][0]
        for itens in [[], [item, item], [dict(item, price=1)], [dict(item, qty=-1)],
                      [dict(item, qty=True)], [dict(item, product=99)]]:
            with self.assertRaises(ValueError):
                executar(self.db, dict(PEDIDO, items=itens))
        self.assertEqual(self.dados()["customers"], [])
        self.assertEqual(self.dados()["orders"], [])

    def test_rollback_entrega_parcial(self):
        executar(self.db, dict(PRODUTO, name="Coxinha"))
        executar(self.db, dict(PEDIDO, items=PEDIDO["items"] + [dict(product=2, qty=2, price=450)]))
        for status in ["em_producao", "pronto"]:
            executar(self.db, etapa(status))
        # Simula uma divergência de estoque anterior à migração.
        with self.db:
            self.db.execute("UPDATE produtos SET estoque_atual=0 WHERE id=2")
        with self.assertRaisesRegex(ValueError, "Reponha"):
            executar(self.db, etapa("entregue"))
        dados = self.dados()
        self.assertEqual(dados["products"][0]["stock"], 5)
        self.assertEqual(dados["orders"][0]["status"], "pronto")
        self.assertEqual(len(dados["moves"]), 2)

    def test_entrada_validada_e_produto_duplicado(self):
        with self.assertRaises(ValueError):
            executar(self.db, dict(PRODUTO, name=" pão de QUEIJO "))
        with self.assertRaises(ValueError):
            executar(self.db, dict(action="stock", id=1, qty=-1, source="Produção"))
        executar(self.db, dict(action="stock", id=1, qty=7, source="Produção"))
        self.assertEqual(self.dados()["products"][0]["stock"], 12)

    def test_mesmo_nome_telefones_diferentes(self):
        executar(self.db, PEDIDO)
        executar(self.db, dict(PEDIDO, phone="81911110000",
                               items=[dict(product=1, qty=1, price=450)]))
        self.assertEqual(len(self.dados()["customers"]), 2)

    def test_migracao_preserva_estoque_e_recupera_data(self):
        with closing(conectar()) as db:
            db.executescript("""
                CREATE TABLE produtos(id INTEGER PRIMARY KEY,nome TEXT,preco REAL,
                                      estoque_atual INTEGER,estoque_minimo INTEGER);
                CREATE TABLE pedidos(id INTEGER PRIMARY KEY,cliente_id INTEGER,
                                     data_pedido TEXT,status TEXT);
                INSERT INTO produtos VALUES(1,'Pão',2,8,5);
                INSERT INTO pedidos VALUES(1,NULL,'2026-03-04 12:00:00','entregue');
                CREATE TABLE movimentacao_estoque(id INTEGER PRIMARY KEY,produto_id INTEGER,
                    tipo TEXT,quantidade INTEGER,data_mov TEXT,origem TEXT);
                INSERT INTO movimentacao_estoque VALUES(1,1,'saida',2,'2026-03-05 09:00:00','pedido 1');
            """)
            inicializar(db)
            inicializar(db)
            dados = consultar(db)
            self.assertEqual(dados["orders"][0]["delivered"], "2026-03-05 09:00:00")
            self.assertEqual(dados["products"][0]["stock"], 8)

    def test_sessoes_demo_independentes(self):
        base = exemplo()
        with closing(conectar()) as outra:
            self.db.deserialize(base)
            outra.deserialize(base)
            executar(self.db, dict(action="stock", id=1, qty=4, source="Produção"))
            self.assertEqual(self.dados()["products"][0]["stock"],
                             consultar(outra)["products"][0]["stock"] + 4)

    def test_concorrencia_ultima_unidade(self):
        with TemporaryDirectory() as pasta:
            arquivo = Path(pasta) / "teste.db"
            with closing(conectar(arquivo)) as db:
                inicializar(db)
                executar(db, dict(PRODUTO, stock=1))

            def comprar(nome):
                with closing(conectar(arquivo)) as db:
                    try:
                        executar(db, dict(PEDIDO, name=nome,
                                          items=[dict(product=1, qty=1, price=450)]))
                        return True
                    except ValueError as erro:
                        self.assertIn("insuficiente", str(erro))
                        return False

            with ThreadPoolExecutor(max_workers=2) as pool:
                self.assertEqual(sum(pool.map(comprar, ("A", "B"))), 1)
            with closing(conectar(arquivo)) as db:
                self.assertEqual(consultar(db)["products"][0]["reserved"], 1)


if __name__ == "__main__":
    unittest.main()
