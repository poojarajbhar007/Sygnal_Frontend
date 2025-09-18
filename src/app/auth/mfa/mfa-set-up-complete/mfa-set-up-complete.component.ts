import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-mfa-set-up-complete',
  templateUrl: './mfa-set-up-complete.component.html',
  styleUrls: ['./mfa-set-up-complete.component.scss']
})
export class MfaSetUpCompleteComponent {

  private authServerUrl: string;

  constructor(
    public router: Router,
    private configs: Configuration,
    private dataService: DataService,
    private notificationService: NotificationHandlerService,
  ) {
    this.authServerUrl = configs.authServerAPIURL;
  }

  complete() {
    this.router.navigate(['/auth/company-login'])
  }
}
