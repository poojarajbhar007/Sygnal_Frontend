import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { StorageHandlerService } from 'src/shared/services/global/storagehandler.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-mfa-validate',
  templateUrl: './mfa-validate.component.html',
  styleUrls: ['./mfa-validate.component.scss']
})
export class MfaValidateComponent {
  qrCodeData: string;
  private authServerUrl: string;
  public userName: string;
  isResendEnable = false;
  otpCode: string = '';
  isVerified: boolean | null = null;
  isBackupOptionSelected: boolean | null = null;
  public backupEmail: string;
  public attemptCount: number = 0;
  public isButtonDisabled: boolean = false;

  constructor(
    public router: Router,
    private dataService: DataService,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private userDetailsService: StorageUserDetailsHandlerService,
    private configs: Configuration
  ) {
    this.authServerUrl = configs.authServerAPIURL;
  }

  ngOnInit(): void {
    this.userName = this.userDetailsService.getLoggedInUserName();
  }

  performNavigationAction(action: boolean) {
    this.loadBackupEmail(action);
  }

  loadBackupEmail(action) {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.userController + 'GetUserBackupEmail';
    this.dataService.getAllByGet<any>(url, null, this.authServerUrl)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            //gets company data
            if (data.returnObject) {
              this.backupEmail = data.returnObject.backup2FaEmail;
              this.isBackupOptionSelected = action;
            }
          }
          else {
            this.backupEmail = "";
            this.isBackupOptionSelected = action;
          }
          this.blockUIService.stopBlockUILoader();
        }
        else {
          console.log('error');
          this.notificationService.error(null);
        }
      });
  }

  validateCode() {
    this.attemptCount++;
    this.blockUIService.startBlockUILoader();
  
    const url = this.configs.authAccountController + this.configs.validateCode;
    var params: any = {
      email: this.userName,
      code: this.otpCode
    };
  
    this.dataService.getAllByPost<any>(url, params, this.authServerUrl)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            if (data.returnObject) {
              this.isVerified = data.returnObject;
              if (this.isVerified) {
                this.router.navigate(['/auth/company-login']);
              } else {
                this.notificationService.error("Invalid Code! Please try again");
              }
            }
          } else {
            this.notificationService.error(data.messages[0].description);
          }
        } else {
          console.log('error');
          this.notificationService.error(null);
        }
  
        if (this.attemptCount >= 3) {
          this.isButtonDisabled = true;
          setTimeout(() => {
            this.attemptCount = 0;
            this.isButtonDisabled = false;
          }, 15000);
        }
      });
  }  

  refreshPage() {
    this.isBackupOptionSelected = !this.isBackupOptionSelected;
  }
}
