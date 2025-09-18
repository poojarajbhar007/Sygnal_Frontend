import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { StorageHandlerService } from 'src/shared/services/global/storagehandler.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-mfa-intro',
  templateUrl: './mfa-intro.component.html',
  styleUrls: ['./mfa-intro.component.scss']
})
export class MfaIntroComponent {
  private authServerUrl: string;
  public userName: string;
  @Output() moveNext = new EventEmitter<void>();
  @Input() isUserProfile;

  constructor(
    public router: Router,
    private dataService: DataService,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private userDetailsService: StorageUserDetailsHandlerService,
    private configs: Configuration,
    private storageService: StorageHandlerService
  ) {
    this.authServerUrl = configs.authServerAPIURL;
    this.userName = this.userDetailsService.getLoggedInUserName();
  }

  onMoveToNext(): void {
    this.moveNext.emit();
  }

  setLoginReminder() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.accountController + this.configs.setLoginReminder + '?email=' + this.userName;

    this.dataService.getAllByPost<any>(url, null, this.authServerUrl)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            //gets company data
            if (data.returnObject) {
              this.storageService.setLocalStorage("reminderSent", JSON.stringify(true));
              this.router.navigate(['/auth/company-login']);
            }
          }
          else {
            this.notificationService.error(data.messages[0].description);
          }
          this.blockUIService.stopBlockUILoader();
        }
        else {
          console.log('error');
          this.notificationService.error(null);
        }
      });
  }
}