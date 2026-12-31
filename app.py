"""Entrada do Streamlit. O banco local só é aberto em modo persistente explícito."""
import os
import sqlite3
from contextlib import closing
from pathlib import Path

import streamlit as st

from padaria.demo import exemplo
from padaria.loja import agora, conectar, consultar, executar, inicializar

ROOT = Path(__file__).parent
ARQUIVO = os.getenv("PADARIA_DB")
st.set_page_config(page_title="Café em Família · Gestão da padaria", page_icon="🥐", layout="wide")


@st.cache_data(show_spinner=False, max_entries=2)
def base_demo(dia):
    return exemplo()


@st.cache_resource(show_spinner=False)
def interface(js_mtime, css_mtime):
    return st.components.v2.component(
        "padaria",
        js="/* Café em Família */\n" + (ROOT / "dist/main.js").read_text("utf-8"),
        css="/* Café em Família */\n" + (ROOT / "dist/main.css").read_text("utf-8"),
    )


def abrir():
    if ARQUIVO:
        db = conectar(ARQUIVO)
        inicializar(db)
    else:
        db = conectar()
        if "banco" not in st.session_state:
            st.session_state.banco = base_demo(agora()[:10])
        db.deserialize(st.session_state.banco)
    return db


def processar():
    cmd = st.session_state["loja"].command
    if not isinstance(cmd, dict) or not isinstance(cmd.get("token"), str):
        return
    token = cmd["token"]
    if st.session_state.get("resposta", {}).get("token") == token:
        return
    try:
        if cmd.get("action") == "reset" and not ARQUIVO:
            st.session_state.banco = base_demo(agora()[:10])
            mensagem = "Demonstração reiniciada."
        else:
            with closing(abrir()) as db:
                mensagem = executar(db, cmd)
                if not ARQUIVO:
                    st.session_state.banco = db.serialize()
        st.session_state.resposta = dict(token=token, ok=True, message=mensagem)
    except ValueError as erro:
        st.session_state.resposta = dict(token=token, ok=False, message=str(erro))
    except sqlite3.Error:
        st.session_state.resposta = dict(token=token, ok=False, message="Falha ao salvar. Atualize e tente novamente.")


st.html("""<style>
[data-testid="stHeader"], [data-testid="stToolbar"], [data-testid="stDecoration"] {display:none}
[data-testid="stMainBlockContainer"] {padding:0; max-width:none}
[data-testid="stMainBlockContainer"] [data-testid="stVerticalBlock"] {gap:0}
</style>""")
with closing(abrir()) as banco:
    dados = consultar(banco)
painel = interface(*[(ROOT / f"dist/main.{ext}").stat().st_mtime_ns for ext in ("js", "css")])
painel(key="loja", data=dict(**dados, demo=not ARQUIVO, result=st.session_state.get("resposta")),
       on_command_change=processar)
