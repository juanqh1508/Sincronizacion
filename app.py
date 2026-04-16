import os
import json
from flask import Flask, render_template, jsonify, request
from pathlib import Path
from datetime import datetime

app = Flask(__name__)

SETTINGS_FILE = 'settings.json'

def load_settings():
    if os.path.exists(SETTINGS_FILE):
        try:
            with open(SETTINGS_FILE, 'r') as f:
                return json.load(f)
        except:
            pass
    # Ruta por defecto inicial (intenta detectar OneDrive)
    default_path = os.environ.get('OneDriveConsumer') or os.environ.get('OneDrive') or str(Path.home() / "OneDrive")
    return {"path": default_path, "hidden": [], "assignments": {}}

def save_settings(settings):
    with open(SETTINGS_FILE, 'w') as f:
        json.dump(settings, f)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/settings', methods=['GET', 'POST'])
def handle_settings():
    settings = load_settings()
    if request.method == 'POST':
        new_path = request.json.get('path')
        hidden_list = request.json.get('hidden')
        assignments = request.json.get('assignments')
        
        if new_path is not None:
            if not os.path.exists(new_path):
                return jsonify({"error": "La ruta no existe en esta computadora."}), 400
            settings['path'] = new_path
            
        if hidden_list is not None:
            settings['hidden'] = hidden_list
            
        if assignments is not None:
            settings['assignments'] = assignments
            
        save_settings(settings)
        return jsonify({"success": True})
    
    return jsonify(settings)

@app.route('/api/sync-status')
def sync_status():
    settings = load_settings()
    base_path = Path(settings['path'])
    
    if not base_path.exists():
        return jsonify({"error": "La ruta configurada no existe. Por favor, ve a ajustes y selecciona una carpeta válida."}), 400

    data = []
    try:
        # Listar carpetas de Infoplazas
        for folder in base_path.iterdir():
            if folder.is_dir():
                # Buscar el archivo más reciente en esta carpeta
                files = list(folder.glob('*'))
                if not files:
                    last_sync = "Sin archivos"
                    timestamp = 0
                    status = "warning"
                else:
                    # Obtener el archivo con la fecha de modificación más reciente
                    latest_file = max(files, key=lambda f: f.stat().st_mtime)
                    mtime = latest_file.stat().st_mtime
                    timestamp = mtime
                    last_sync_dt = datetime.fromtimestamp(mtime)
                    last_sync = last_sync_dt.strftime('%d/%m/%Y %H:%M:%S')
                    
                    # Calcular estado basado en la antigüedad (días)
                    diff_seconds = (datetime.now() - last_sync_dt).total_seconds()
                    diff_days = diff_seconds / 86400

                    if diff_days <= 3:
                        status = "success"   # Al día (0-3 días)
                    elif diff_days <= 7:
                        status = "warning"   # Reciente (4-7 días)
                    else:
                        status = "danger"    # Atrasado (>7 días)

                data.append({
                    "infoplaza": folder.name,
                    "last_sync": last_sync,
                    "timestamp": timestamp,
                    "status": status,
                    "file_count": len(files)
                })
        
        # Ordenar por nombre
        data.sort(key=lambda x: x['infoplaza'])
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
