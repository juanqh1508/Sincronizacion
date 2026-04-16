# Panel de Monitoreo de Sincronización Infoplazas

Este es un panel web moderno desarrollado con **Flask** para monitorear el estado de sincronización de diferentes carpetas de Infoplazas en OneDrive.

## Requisitos

- Python 3.x
- Flask

## Instalación

1. Instala las dependencias:
   ```bash
   pip install flask
   ```

2. Configura la ruta de tu carpeta de OneDrive en `app.py`:
   ```python
   ONEDRIVE_PATH = 'C:/Users/TU_USUARIO/OneDrive/CARPETA_DE_DATOS'
   ```

## Ejecución

Para iniciar el servidor:
```bash
python app.py
```

Luego accede a `http://127.0.0.1:5000` en tu navegador.

## Características

- **Vista Moderna**: Interfaz dark mode con efectos de glassmorphism.
- **Estado en Tiempo Real**: Visualiza la fecha exacta del último archivo sincronizado en cada carpeta.
- **Indicadores de Color**: 
  - 🟢 **Verde**: Sincronizado recientemente (< 6 horas).
  - 🟡 **Amarillo**: Sincronizado hace más de 6 horas.
  - 🔴 **Rojo**: Atrasado (más de 24 horas sin sincronización).
- **Botón de Actualización**: Recarga los datos instantáneamente sin refrescar la página.
