import io
import json
import unittest

from api.cafe import app
from padaria.loja import agora


def requisicao(payload=None):
    entrada = json.dumps(payload).encode()
    resposta = {}
    environ = {
        "REQUEST_METHOD": "GET" if payload is None else "POST",
        "CONTENT_LENGTH": str(len(entrada)),
        "wsgi.input": io.BytesIO(entrada),
    }

    def iniciar(status, headers):
        resposta.update(status=status, headers=dict(headers))

    resposta["data"] = json.loads(b"".join(app(environ, iniciar)))
    return resposta


class DemoPublicaTest(unittest.TestCase):
    def test_historico_isolado_e_reinicio(self):
        base = requisicao()
        self.assertEqual(base["status"], "200 OK")
        self.assertIn("no-store", base["headers"]["Cache-Control"])
        saldo = base["data"]["products"][0]["stock"]
        entrada = {"action": "stock", "id": 1, "qty": 5, "source": "Teste"}
        registro = {"command": entrada, "at": agora()}
        resposta = requisicao({"command": entrada, "history": [registro]})
        self.assertEqual(resposta["data"]["products"][0]["stock"], saldo + 10)
        self.assertEqual(requisicao()["data"]["products"][0]["stock"], saldo)
        reset = requisicao({"command": {"action": "reset"}, "history": [registro]})
        self.assertEqual(reset["data"]["products"][0]["stock"], saldo)

    def test_historico_invalido(self):
        for historico in [[None], [1] * 121, [{"command": {"action": "stock"}}]]:
            r = requisicao({"history": historico, "command": {"action": "order"}})
            self.assertEqual(r["status"], "400 Bad Request")
            self.assertNotIn("products", r["data"])


if __name__ == "__main__":
    unittest.main()
