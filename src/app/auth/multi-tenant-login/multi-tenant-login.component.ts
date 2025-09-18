import { Component, OnInit } from '@angular/core';
import { UntypedFormGroup, FormBuilder, FormControl, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { FormHandlerService } from '../../../shared/services/global/form-handler.service';
import { Configuration } from '../../../shared/utilities/configuration';
import { DataService } from '../../../shared/services/global/data.service';
import { AuthTokenHandlerService } from '../../../shared/services/global/authenciation-token-handler';
import { UILoaderService } from '../../../shared/services/global/ui-loader.service';
import { NotificationHandlerService } from '../../../shared/services/global/notification.service';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { StorageUserDetailsHandlerService } from '../../../shared/services/global/storageuserdetailshandler';
import { StorageHandlerService } from 'src/shared/services/global/storagehandler.service';

@Component({
    selector: 'multi-tenant-login',
    templateUrl: './multi-tenant-login.component.html',
    styleUrls: ['./multi-tenant-login.component.scss']
})
export class MultiTenantLoginComponent implements OnInit {

    public parentForm: UntypedFormGroup;
    private authServerUrl: string;
    public companyList: any[];
    private userId: string;
    public userName: string;
    broadCastChannel = new BroadcastChannel('authentication');

    constructor(private formsHandler: FormHandlerService, public router: Router,
        private dataService: DataService, private configs: Configuration,
        private notificationService: NotificationHandlerService,
        private authTokenService: AuthTokenHandlerService,
        private blockUIService: UILoaderService,
        private userDetailsService: StorageUserDetailsHandlerService,
        private storageService: StorageHandlerService
    ) {
        this.authServerUrl = configs.authServerAPIURL;
    }

    ngOnInit(): void {
        this.userName = this.userDetailsService.getLoggedInUserName();
        this.userId = this.userDetailsService.getLoggedInUserID();
        this.loadCompanyDetails();
    }

    loadCompanyDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.companyController + 'GetUserCompanies';
        var params: any = {
            email: this.userName
        };

        this.dataService.getAllByGet<any>(url, params, this.authServerUrl)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //gets company data
                        if (!_.isEmpty(data.returnObject)) {
                            this.companyList = data.returnObject;
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                    this.blockUIService.stopBlockUILoader();
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    switchCompany(clientId) {
        const url: string = this.configs.authAccountController + 'CompanyLogin';
        var params: any = {
            IsUserValidationRequest: false,
            ClientId: clientId,
            UserName: this.userDetailsService.getLoggedInUserName()
        };

        this.blockUIService.startBlockUILoader();

        this.dataService
            .getAllByPost(url, params, this.authServerUrl)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe((data: any) => {
                if (data != null) {
                    if (data.isUserValidated) {
                        //login logics to be added
                        this.authTokenService.setTokens(data);
                        this.router.navigate(['/dashboard/landing']);
                        // this.signinSubject.next(true);
                        this.broadCastChannel.postMessage('companyLogin');
                    }
                    else {
                        //error messages here
                        this.notificationService.error(data.loginValidationMessage);
                    }
                }

            }, error => () => {
                this.blockUIService.stopBlockUILoader();

            });

    }

    signout() {
        try {
            this.storageService.removeLocalStorage('id_token');
            this.storageService.removeLocalStorage('is2FaSetUpCompleted');
            this.storageService.removeLocalStorage('reminderSent');
            this.storageService.removeLocalStorage('is2FaEnabled');
            this.router.navigate(['./auth/login', {}]);
        }
        catch (err) {

        }
    }

}
