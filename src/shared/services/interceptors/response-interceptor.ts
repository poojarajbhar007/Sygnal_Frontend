import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpResponse, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { tap, catchError, map, switchMap } from 'rxjs/operators';
import { LogoutHandlerService } from '../global/logout-handler.service';
import { AuthTokenHandlerService } from '../global/authenciation-token-handler';
import { Router } from '@angular/router';
import { Configuration } from 'src/shared/utilities/configuration';
import { StorageHandlerService } from '../global/storagehandler.service';
import { StorageUserDetailsHandlerService } from '../global/storageuserdetailshandler';
import moment from 'moment';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';

@Injectable()
export class ResponseInterceptor implements HttpInterceptor {

    constructor(private logoutService: LogoutHandlerService, private authtoken: AuthTokenHandlerService,private configObj: Configuration,
        private storageHandler: StorageHandlerService,
        private storageUserHandler: StorageUserDetailsHandlerService,
        private router: Router,
        private dialog: MatDialog) {
    }

    intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
        return next.handle(request).pipe(
            tap(evt => {
                if (evt instanceof HttpResponse) { }
            }),
            catchError(err => {
              
                if(err instanceof HttpErrorResponse && err.status === 401)
                {  
                    if (this.authtoken.isTokenExpired()) {
                        return this.handle401Error(request, next);    
                    } else if (!this.authtoken.isTokenExpired()){
                        this.router.navigate(['./dashboard', {}]);
                    }
                }              
                const error = err.error.message || err.statusText;
                return throwError(error);
            }), map(event => {
                if (event instanceof HttpResponse) {
                    if (event.body.isError == true && event.body.statusCode == 403) { this.router.navigate(['./dashboard', {}]); }
                }
                return event;
            }), catchError(null));
    }

    private addToken(request: HttpRequest<any>): HttpRequest<any> {
        let authHeader = '';
        let serverUrl = '';
        const accessToken = this.storageHandler.getLocalStorage('id_token');

        if (request.params.has('isBasiAutherization')) {
            authHeader = 'Basic ' + btoa(this.configObj.basicAuthUserName + ':' + this.configObj.basicAuthPassword);
        }
        else if (!request.params.has('isBasiAutherization') && accessToken) {
            authHeader = 'Bearer ' + accessToken;
            serverUrl = this.storageUserHandler.getServerUrl();
        }
        if (accessToken) {
          request = request.clone({
            setHeaders: {
                'Authorization': authHeader,
                'Ocp-Apim-Subscription-Key': this.configObj.ocpApimSubscriptionKey,
                'Content-Type': 'application/json', 
                'If-Modified-Since': 'Mon, 26 Jul 1997 05:00:00 GMT',
                'Cache-Control': 'no-cache',
                'Pragma': 'no-cache',
                'TimeZone-Offset': `${new Date().getTimezoneOffset()}`,
                'Browser-Time': moment().format()
            },
            url: serverUrl ? request.url.replace("*", serverUrl) : request.url.replace("*", "")
        });
        }
        return request;
      }

    private handle401Error(
        request: HttpRequest<any>,
        next: HttpHandler
      ) : Observable<HttpEvent<any>> {
        return this.authtoken.refreshToken().pipe(
          switchMap(() => {
            return next.handle(this.addToken(request))
          }),
          catchError((error) => {
            let model = {
                title: "Session Expired",
                message: "Your session will be refreshed now.", showCloseButton: false,
                buttonOne: "Ok"
            }

            let dialogRef = this.dialog.open(ConfirmationDialogComponent, { data: model, disableClose: true, width: "330px", panelClass: "hcc-cd" });

            dialogRef.componentInstance.onSuccess.subscribe((result: boolean) => {
                if (result) {
                    dialogRef.close();
                }
            });

            dialogRef.afterClosed().subscribe(result => {
                this.logoutService.logout();
                return;
            });
           return throwError(() => error);
        })
        )
      }
}