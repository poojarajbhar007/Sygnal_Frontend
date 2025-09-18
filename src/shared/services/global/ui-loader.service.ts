import { Injectable } from '@angular/core';
import { BlockUI, NgBlockUI } from 'ng-block-ui';
import { Configuration } from '../../utilities/configuration';
import * as _ from 'underscore';

@Injectable()
export class UILoaderService {

    @BlockUI() blockUI: NgBlockUI;
    private languageFileObject: any;

    /**
     * Constructor.
     */
    constructor(private configuration: Configuration) {
        this.languageFileObject = this.configuration.languageFileObject;
    }

    /**
     * Start Block UI Loader.
     */
    public startBlockUILoader(customDisplayMsg?: string) {

        var displayMessage = !_.isEmpty(customDisplayMsg) ? customDisplayMsg : this.languageFileObject.default.Shared.blockUI.PleaseWait;

        this.blockUI.start(displayMessage);
    }

    /**
     * Stop Block UI Loader.
     */
    public stopBlockUILoader() {

        this.blockUI.stop();
    }
}