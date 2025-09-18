import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from "rxjs/operators";
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-common-auth',
  templateUrl: './common-auth.component.html',
  styleUrls: ['./common-auth.component.scss']
})
export class CommonAuthComponent {

    private authServerUrl: string;
    version: string = "1.0.0";

    constructor(
        public router: Router,
        private dataService: DataService,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        private userDetailsService: StorageUserDetailsHandlerService,
        private configs: Configuration
      ) {
        this.authServerUrl = configs.authServerAPIURL;
        this.getVersion();
    }

    public getVersion() {
        const url: string = this.configs.authVersionController;
        this.blockUIService.startBlockUILoader();
        this.dataService
          .getAllByGet(url, {}, this.authServerUrl)
          .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
          .subscribe((data: any) => {
            if (data !== null) {
              if (!data.isError) { this.version = data.returnObject; }
              else { this.notificationService.error(data.loginValidationMessage); }
            }
    
          }, error => () => { this.blockUIService.stopBlockUILoader(); });
    }
}
