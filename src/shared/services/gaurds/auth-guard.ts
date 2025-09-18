import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { StorageHandlerService } from '../global/storagehandler.service';
import { AuthTokenHandlerService } from '../global/authenciation-token-handler';

@Injectable()
export class AuthGuard {

    constructor(private storageHandlerService: StorageHandlerService, public router: Router, public authTokenHandlerService: AuthTokenHandlerService,
        private storageService: StorageHandlerService
    ) {
    }
    canActivate(
        next: ActivatedRouteSnapshot,
        state: RouterStateSnapshot
    ): Observable<boolean> | Promise<boolean> | boolean {

        //if token not found
        return this.checkValidity();
    }

    checkValidity() {

        //token not found
        if (this.storageHandlerService.getLocalStorage('id_token') == null) {
            this.router.navigate(['/auth/login']);
            return false;
        }

        //token expired
        if (this.authTokenHandlerService.isTokenExpired()) {
            this.router.navigate(['/auth/login']);
            return false;
        }

        if (this.authTokenHandlerService.isReminderSent()) {
            if (this.router.getCurrentNavigation().finalUrl?.toString() === '/auth/company-login') {
                return true;
            }
            else if (this.router.getCurrentNavigation().finalUrl?.toString() !== '/auth/company-login' &&
                this.router.getCurrentNavigation().previousNavigation?.finalUrl?.toString() !== '/auth/company-login') {
                this.router.navigate(['auth/company-login']);
                return false;
            }
        }

        if (this.authTokenHandlerService.isMfaConfigured()) {

            const reminderSent = JSON.parse(this.storageService.getLocalStorage('reminderSent') || 'false');

            if (
                reminderSent &&
                this.router.getCurrentNavigation().finalUrl?.toString() === '/auth/company-login' &&
                this.router.getCurrentNavigation().previousNavigation?.finalUrl?.toString().split(';')[0] === '/auth/mfa-setup' &&
                this.router.url !== '/auth/company-login') {
                return true;
            }
            else if (this.router.getCurrentNavigation().finalUrl?.toString() !== '/auth/mfa-validation' &&
                this.router.getCurrentNavigation().previousNavigation?.finalUrl?.toString() !== '/auth/mfa-validation') {
                this.router.navigate(['/auth/mfa-validation']);
                return false;
            }
        }

        if (this.authTokenHandlerService.isTempLogin() && this.authTokenHandlerService.isOTPEnabled() && !this.authTokenHandlerService.isMfaActiveForUser()
            && this.router.getCurrentNavigation().finalUrl?.toString() !== '/auth/login-otp' && this.router.getCurrentNavigation().previousNavigation?.finalUrl?.toString() !== '/auth/login-otp') {
            this.router.navigate(['auth/login-otp']);
            return false;
        }

        if ((!this.authTokenHandlerService.isTempLogin() &&
            !this.authTokenHandlerService.isMfaConfigured() &&
            !this.authTokenHandlerService.isMfaActiveForUser() &&
            !this.authTokenHandlerService.isOTPEnabled() &&
            (this.router.getCurrentNavigation().finalUrl?.toString() === '/auth/login-otp' ||
                this.router.getCurrentNavigation().finalUrl?.toString() === '/auth/mfa-setup' ||
                this.router.getCurrentNavigation().finalUrl?.toString() === '/auth/mfa-validation' ||
                this.router.getCurrentNavigation().finalUrl?.toString() === '/auth/mfa-complete'))
            || (this.authTokenHandlerService.isTempLogin() &&
                !this.authTokenHandlerService.isMfaConfigured() &&
                !this.authTokenHandlerService.isMfaActiveForUser() &&
                !this.authTokenHandlerService.isOTPEnabled() &&
                this.router.getCurrentNavigation().finalUrl?.toString() !== '/auth/company-login')) {
            this.router.navigate(['auth/company-login']);
            return false;
        }

        if (!this.authTokenHandlerService.isMfaConfigured() && this.authTokenHandlerService.isMfaActiveForUser()) {

            const setUpDone = JSON.parse(this.storageService.getLocalStorage('is2FaSetUpCompleted') || 'false');

            if (setUpDone) {
                if (this.router.getCurrentNavigation().finalUrl?.toString() === '/auth/mfa-complete' &&
                    this.router.getCurrentNavigation().previousNavigation?.finalUrl?.toString() === '/auth/mfa-setup') {
                    return true;
                }
                else if (
                    this.router.getCurrentNavigation().previousNavigation?.finalUrl?.toString() !== '/auth/company-login') {
                    if (this.router.getCurrentNavigation().finalUrl?.toString() === '/auth/company-login') { return true; }
                    else {
                        this.router.navigate(['auth/company-login']);
                        return false;
                    }
                }
            }

            if (this.router.getCurrentNavigation().finalUrl?.toString() !== '/auth/mfa-setup' &&
                this.router.getCurrentNavigation().previousNavigation?.finalUrl?.toString() !== '/auth/mfa-setup') {
                this.router.navigate(['auth/mfa-setup']);
                return false;
            }
        }

        return true;

    }

}