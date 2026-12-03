import Application from '../Application';
import Resources from '../Utils/Resources';
import DeskSetup from './DeskSetup';
import MonitorScreen from './MonitorScreen';
import Environment from './Environment';
import Decor from './Decor';
import CoffeeSteam from './CoffeeSteam';
import AudioManager from '../Audio/AudioManager';
import HoverInfo from './HoverInfo';
export default class World {
    application: Application;
    scene: THREE.Scene;
    resources: Resources;

    // Objects in the scene
    environment: Environment;
    decor: Decor;
    deskSetup: DeskSetup;
    monitorScreen: MonitorScreen;
    coffeeSteam: CoffeeSteam;
    audioManager: AudioManager;
    hoverInfo: HoverInfo;

    constructor() {
        this.application = new Application();
        this.scene = this.application.scene;
        this.resources = this.application.resources;
        // Wait for resources
        this.resources.on('ready', () => {
            // Setup
            this.environment = new Environment();
            this.decor = new Decor();
            this.deskSetup = new DeskSetup();
            this.monitorScreen = new MonitorScreen();
            this.coffeeSteam = new CoffeeSteam();
            this.audioManager = new AudioManager();
            this.hoverInfo = new HoverInfo();
        });
    }

    update() {
        if (this.monitorScreen) this.monitorScreen.update();
        if (this.deskSetup) this.deskSetup.update();
        if (this.environment) this.environment.update();
        if (this.coffeeSteam) this.coffeeSteam.update();
        if (this.audioManager) this.audioManager.update();
        if (this.hoverInfo) this.hoverInfo.update(this.application.time.delta);
    }
}
