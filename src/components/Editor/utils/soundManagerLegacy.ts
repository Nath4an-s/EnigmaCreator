export class SoundManagerLegacy {
    private sounds: string[] = [];
    private audioContext: AudioContext | null = null;

    async initialize(): Promise<void> {
        try {
            const response = await fetch('sounds/sounds.json');
            this.sounds = await response.json();
            this.createSoundElements();
        } catch (error) {
            console.error('Failed to load sounds:', error);
        }
    }

    private createSoundElements(): void {
        const soundsListElement = document.getElementById('soundsList');
        if (!soundsListElement) return;

        this.sounds.forEach(sound => {
            const soundElement = document.createElement('div');
            soundElement.className = 'sound-item';

            const button = document.createElement('button');
            button.className = 'sound-button';
            button.textContent = sound.replace('.mp3', '').replace('.wav', '');
            button.addEventListener('click', () => this.playSound(sound));

            soundElement.appendChild(button);
            soundsListElement.appendChild(soundElement);
        });
    }

    private async playSound(fileName: string): Promise<void> {
        try {
            if (!this.audioContext) {
                this.audioContext = new AudioContext();
            }

            const response = await fetch(`sounds/${fileName}`);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);

            const source = this.audioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(this.audioContext.destination);
            source.start();
        } catch (error) {
            console.error('Error playing sound:', error);
        }
    }

    getSounds(): string[] {
        return [...this.sounds];
    }

    hasSounds(): boolean {
        return this.sounds.length > 0;
    }
}
