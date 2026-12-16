# Cria os arquivos de apoio dos testes (imagens e um som curto) em tests/saida/
import os, shutil, struct, subprocess, wave
from PIL import Image
os.makedirs('tests/saida', exist_ok=True)
Image.new('RGB', (900, 600), (200, 60, 60)).save('tests/saida/img0.png')
Image.new('RGB', (900, 600), (60, 120, 200)).save('tests/saida/img1.png')
im = Image.new('RGB', (800, 500), (200, 160, 90)); im.save('tests/saida/teste.png')
w = wave.open('tests/saida/som.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000)
w.writeframes(b''.join(struct.pack('<h', int(3000 * ((i // 20) % 2 * 2 - 1))) for i in range(16000))); w.close()
# GIF animado (3 quadros), GIF de um quadro só (deve virar imagem comum) e um vídeo WebM com áudio (precisa do ffmpeg)
quadros = [Image.new('RGB', (320, 200), c) for c in ((200, 60, 60), (60, 200, 60), (60, 60, 200))]
quadros[0].save('tests/saida/anim.gif', save_all=True, append_images=quadros[1:], duration=150, loop=0)
Image.new('RGB', (320, 200), (90, 90, 90)).save('tests/saida/parado.gif')
if shutil.which('ffmpeg') and not os.path.exists('tests/saida/clipe.webm'):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=size=320x180:rate=15:duration=8', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=8',
                    '-c:v', 'libvpx', '-b:v', '150k', '-c:a', 'libvorbis', '-shortest', 'tests/saida/clipe.webm'], check=False)
