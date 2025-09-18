import { Component, ViewEncapsulation } from '@angular/core';
import { Configuration } from 'src/shared/utilities/configuration';
import { HttpClient } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';
import { Router, NavigationStart, NavigationError, NavigationCancel, NavigationEnd } from '@angular/router';
import { UILoaderService } from '../shared/services/global/ui-loader.service';


@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    encapsulation: ViewEncapsulation.None
})
export class AppComponent {


    title = 'devtemplate';
    private languageFileObject: any;
    public configFileObject: any;
    public onlineOffline: boolean = navigator.onLine;

    constructor(public configuration: Configuration, private http: HttpClient, public translate: TranslateService, private router: Router, private blockUIService: UILoaderService) {

        translate.addLangs(['en']);
        translate.setDefaultLang('en');
        this.languageFileObject = this.configuration.languageFileObject;
        this.configFileObject = this.configuration.configFileObject;

        router.events.subscribe((val) => {
            if (val instanceof NavigationStart) {
                this.blockUIService.startBlockUILoader();
            }

            if (val instanceof NavigationError) {
                this.blockUIService.stopBlockUILoader();
            }

            if (val instanceof NavigationCancel) {
                this.blockUIService.stopBlockUILoader();
            }

            if (val instanceof NavigationEnd) {
                this.blockUIService.stopBlockUILoader();
            }
        });

        window.addEventListener('online', () => {
            this.onlineOffline = true;
            this.blockUIService.stopBlockUILoader();
        });

        window.addEventListener('offline', () => {
            this.onlineOffline = false;
            this.blockUIService.startBlockUILoader(this.languageFileObject.default.Shared.blockUI.NoConnection);
        });

    }
}