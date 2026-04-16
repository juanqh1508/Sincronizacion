import os
from pathlib import Path
import time

def create_mock_data():
    base_path = Path('test_onedrive')
    base_path.mkdir(exist_ok=True)
    
    infoplazas = ['Infoplaza Chorrillo', 'Infoplaza David', 'Infoplaza Penonome', 'Infoplaza Colon']
    
    for ip in infoplazas:
        ip_path = base_path / ip
        ip_path.mkdir(exist_ok=True)
        
        # Crear un archivo vacío con fecha de modificación específica
        file_path = ip_path / 'sync_db.sqlite'
        file_path.touch()
        
        # Ajustar fecha de modificación para simular estados
        if 'Chorrillo' in ip:
            # Muy reciente
            pass 
        elif 'David' in ip:
            # Hace 7 horas
            os.utime(file_path, (time.time() - 3600 * 7, time.time() - 3600 * 7))
        elif 'Penonome' in ip:
            # Hace 2 días
            os.utime(file_path, (time.time() - 86400 * 2, time.time() - 86400 * 2))
        else:
            # Sin archivos (borrar si existe)
            file_path.unlink(missing_ok=True)

    print(f"Mock data created in: {base_path.absolute()}")
    print(f"Update ONEDRIVE_PATH in app.py to this path to test.")

if __name__ == '__main__':
    create_mock_data()
