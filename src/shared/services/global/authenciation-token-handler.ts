import { Injectable } from '@angular/core';
import { StorageHandlerService } from './storagehandler.service';
import { NgxPermissionsService } from 'ngx-permissions';
import jwt_decode from "jwt-decode";
import { JwtHelperService } from "@auth0/angular-jwt";
import { map, Observable } from 'rxjs';
import { Configuration } from 'src/shared/utilities/configuration';
import { StorageUserDetailsHandlerService } from './storageuserdetailshandler';
import { DataService } from './data.service';

@Injectable()
export class AuthTokenHandlerService {

    private authServerUrl: string;

    constructor(
        private dataService: DataService,
        private storageService: StorageHandlerService,
        private userDetailsService: StorageUserDetailsHandlerService,
        private configs: Configuration,
        public permissionsService: NgxPermissionsService) {

        this.authServerUrl = configs.authServerAPIURL;

    }

    public setTokens(body: any): void {
        if (typeof body.accessToken !== 'undefined' && body.accessToken != null) {

            this.storageService.setLocalStorage('id_token', body.accessToken);
            this.storageService.setLocalStorage('refresh_token', body.refreshToken);
            // this.setUserInfo();

            // Calculates token expiration.
            let expiryTime = body.expiresIn as number * 1000;
            this.storageService.setLocalStorage('exp', expiryTime.toString());
        }
    }

    public refreshToken(): Observable<any> {
        const url: string = this.configs.authAccountController + 'GetRefreshToken';
        const refreshToken = this.storageService.getLocalStorage('refresh_token');
        var params: any = {
            ClientId: this.userDetailsService.getLoggedInAuthClientId(),
            RefreshToken: refreshToken
        };
        return this.dataService.PostRequestWithBasicAuth(url, params, this.authServerUrl)
            .pipe(map(response => {
                this.setTokens(response);
                return response;
            }));
    }

    public setUserInfo(): void {

        var token = this.storageService.getLocalStorage('id_token');

        var decodedIdToken = jwt_decode(token);
        this.permissionsService.flushPermissions();

        if (decodedIdToken.permission != undefined && decodedIdToken.permission != null) {

            if (Array.isArray(decodedIdToken.permission)) {
                decodedIdToken.permission.forEach(permission => {
                    this.permissionsService.addPermission(permission)
                });
            }
            else {
                this.permissionsService.addPermission(decodedIdToken.permission);
            }
        }
    }

    public isTokenExpired() {

        var token = this.storageService.getLocalStorage('id_token');
        if (token != null) {
            const helper = new JwtHelperService();
            return helper.isTokenExpired(token);
        }
        return true;
    }

    public isTempLogin() {

        var isLimitedAccess: boolean = false;
        var token = this.storageService.getLocalStorage('id_token');
        if (token != null) {
            let decodedIdToken = jwt_decode(token);
            if (decodedIdToken != null) {
                isLimitedAccess = decodedIdToken.isLimitedAccess ? (decodedIdToken.isLimitedAccess === "True") : false;
            }
        }
        return isLimitedAccess;
    }

    public isOTPEnabled(): boolean {
        let isOtpEnabled = false;
        const token = this.storageService.getLocalStorage('id_token');
        if (token !== null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken !== null) {
                isOtpEnabled = decodedIdToken.isOTPEnabled ? !(decodedIdToken.isOTPEnabled === 'False') : false;
            }
        }
        return isOtpEnabled
    }

    public isMfaActiveForUser(): boolean {
        const token = this.storageService.getLocalStorage('id_token');
        if (token !== null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken !== null) {
                return decodedIdToken.isMfaEnabled ? decodedIdToken.isMfaEnabled === 'True' : false;
            }
        }
        return true;
    }

    public isMfaConfigured(): boolean {
        let isMfaConfigured: boolean = false;
        const token = this.storageService.getLocalStorage('id_token');
        if (token !== null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken !== null) {
                isMfaConfigured = decodedIdToken.isMfaConfigured ? decodedIdToken.isMfaConfigured === 'True' : false;
            }
        }
        return isMfaConfigured
    }

    public isReminderSent(): boolean {
        let isReminderSent: boolean = false;
        const token = this.storageService.getLocalStorage('id_token');
        if (token !== null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken !== null) {
                isReminderSent = decodedIdToken.isReminderSent ? decodedIdToken.isReminderSent === 'True' : false;
            }
        }
        return isReminderSent
    }

}




