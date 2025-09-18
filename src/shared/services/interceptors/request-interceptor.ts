import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { StorageHandlerService } from '../global/storagehandler.service';
import { StorageUserDetailsHandlerService } from '../global/storageuserdetailshandler';
import { Configuration } from '../../utilities/configuration';
import moment from 'moment';

@Injectable()
export class RequestInterceptor implements HttpInterceptor {

    constructor(private storageHandler: StorageHandlerService, private storageUserHandler: StorageUserDetailsHandlerService, private configObj: Configuration) { }

    intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {

        let authHeader = '';
        let serverUrl = '';
        let token = this.storageHandler.getLocalStorage('id_token');

        if (request.params.has('isBasiAutherization')) {
            authHeader = 'Basic ' + btoa(this.configObj.basicAuthUserName + ':' + this.configObj.basicAuthPassword);
        }
        else if (!request.params.has('isBasiAutherization') && token) {
            authHeader = 'Bearer ' + token;
            serverUrl = this.storageUserHandler.getServerUrl();
        }

        request = request.clone({
            setHeaders: {
                'Authorization': authHeader,
                'IsRequestFromWeb' : "true",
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

        return next.handle(request);
    }
}

