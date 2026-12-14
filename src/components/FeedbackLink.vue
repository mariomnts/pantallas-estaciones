<template>
  <a class="feedback-link" href="https://github.com/mariomnts/pantallas-estaciones/issues/new" target="_blank" rel="noopener noreferrer" aria-label="Dar feedback en GitHub (se abre en otra pestaña)">Dar feedback</a>
</template>

<style scoped>
.feedback-link {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  bottom: max(12px, env(safe-area-inset-bottom));
  z-index: 100;
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid #475569;
  border-radius: 999px;
  background: #1e293b;
  color: #bfefd5;
  box-shadow: 0 2px 8px #0004;
  font: 700 14px/1 'AdifHauss', sans-serif;
  text-decoration: none;
}
.feedback-link:hover { background: #334155; }
.feedback-link:focus-visible { outline: 2px solid #bfefd5; outline-offset: 2px; }
</style>
