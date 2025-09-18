import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { Configuration } from '../../utilities/configuration';

@Injectable()
export class DataService {

    private restServerURL: string;

    /**
     * Constructor.
     */
    constructor(private http: HttpClient, public _configuration: Configuration) {

        this.restServerURL = _configuration.restServerURL;
    }


    handleError(error: Response) {
        return throwError(() => error.statusText);
    }

    /**
    * get all by get.
    */
    public getAllByGet<t>(actionUrl: any, param?: any, authUrl?: string): Observable<t> {
        var baseUrl: string = authUrl ? authUrl : this.restServerURL;
        const endpointUrl: string = baseUrl + actionUrl;
        return this.http.get<t>(endpointUrl, { params: param })
            .pipe(
                map((response: t) => { return response; }),
                catchError(this.handleError)
            );
    }

    ///**
    // * Get all by reference data by post.
    // */
    public getAllByGetWithJson<T>(actionurl: any, param?: any): Observable<T> {
        //const endpointUrl: string = this._configuration.restServerURL + this._configuration.referenceData;
        return this.http.get<T>(actionurl + JSON.stringify(param))
            .pipe(
                map((response: T) => { return response; }),
                catchError(this.handleError)
            );

    }

    ///**
    // * Get all by Post.
    // */
    public getAllByPost<T>(actionUrl: any, params: any, authUrl?: string): Observable<T> {
        var baseUrl: string = authUrl ? authUrl : this.restServerURL;
        const endpointUrl: string = baseUrl + actionUrl;

        return this.http.post<T>(endpointUrl, params)
            .pipe(
                map((response: T) => { return response; }),
                catchError(this.handleError)
            );
    }

    /**
   * Add.
   */
    public add<T>(actionUrl: any, object: any): Observable<T> {
        const endpointUrl: string = this._configuration.restServerURL + actionUrl;
        return this.http.post<T>(endpointUrl, object)
            .pipe(
                map((response: T) => { return response; }),
                catchError(this.handleError)
            );
    }

    /**
    * Put.
    */
    public put<T>(actionUrl: any, object: any): Observable<T> {
        const endpointUrl: string = this._configuration.restServerURL + actionUrl;
        return this.http.put<T>(endpointUrl, object)
            .pipe(
                map((response: T) => { return response; }),
                catchError(this.handleError)
            );
    }

    /**
    * Update.
    */
    public update<T>(actionUrl: any, object: any): Observable<T> {
        const endpointUrl: string = this._configuration.restServerURL + actionUrl;
        return this.http.patch<T>(endpointUrl, object)
            .pipe(
                map((response: T) => { return response; }),
                catchError(this.handleError)
            );
    }

    /**
    * Delete.
    */
    public delete<T>(actionUrl: any, object: any): Observable<T> {
        const endpointUrl: string = this._configuration.restServerURL + actionUrl;
        const options = {
            body: object
        };
        return this.http.delete<T>(endpointUrl, options)
            .pipe(
                map((response: T) => { return response; }),
                catchError(this.handleError)
            );
    }


    public PostRequestWithBasicAuth<T>(actionUrl: any, params?: any, authUrl?: string): Observable<T> {
        var baseUrl: string = authUrl ? authUrl : this.restServerURL;
        const endpointUrl: string = baseUrl + actionUrl;

        //const myObject: any = { isBasiAutherization: true };
        //const httpParams: HttpParamsOptions = { fromObject: myObject } as HttpParamsOptions;


        const httpParams = new HttpParams()
            .set('isBasiAutherization', 'true');


        return this.http.post<T>(endpointUrl, params, { params: httpParams })
            .pipe(
                map((response: T) => { return response; }),
                catchError(this.handleError)
            );
    }

    public getDocByPost<T>(actionUrl: any, params: any) {
        var baseUrl: string = this.restServerURL;
        const endpointUrl: string = baseUrl + actionUrl;

        return this.http.post(endpointUrl, params, {
            responseType: "blob",
            headers: new HttpHeaders().append("Content-Type", "application/json")
        });
    }


}
