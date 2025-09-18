import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DataService } from '../../../../shared/services/global/data.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { NgxPermissionsService } from 'ngx-permissions';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { GridDataResult, PagerSettings, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { UntypedFormGroup } from "@angular/forms";

@Component({
    selector: 'agecarefinance-landing',
    templateUrl: './agecarefinance-landing.component.html',
    styleUrls: ['./agecarefinance-landing.component.scss']
})
export class AgecarefinanceLandingComponent implements OnInit {
    public gridData: GridDataResult;
    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings;
    public addAgeCareFinanceformGroup: UntypedFormGroup;
    public fileUloadHeader: UntypedFormGroup;
    public addAgeCareFinanceGridData: any[] = [];
    private languageFileObject: any;

    public ageCareFinanceList: any[];
    public statusTypes: any[] = [{ name: 'Active', status: true }, { name: 'Inactive', status: false }];
    public updateByname: string;
    public period: string;
    public lastUpdate: string;
    public fileStatus: string;
    public uploadErrors: any;
    public files: FileList;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private configService: Configuration,
        private paginationService: PaginationConfigService) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.languageFileObject = this.configService.languageFileObject;
    }

    ngOnInit() {
        this.loadFinanceDetails();
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.ageCareFinanceList, this.state);
    }

    loadFinanceDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.ageCareFinanceController + 'GetAgeCareFinance';

        var params: any = {};
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.ageCareFinanceList = data.returnObject;
                            this.ageCareFinanceList.forEach((d) => {
                                if(d.createdDate){
                                    d.createdDate = new Date(d.createdDate);
                                }});
                            this.gridData = process(this.ageCareFinanceList, this.state);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    downloadTemplateUploaded() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.ageCareFinanceController + 'GetDownloadTemplate';
        var params: any = {};
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            window.location.assign(data.returnObject);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    downloadErrorData(errors) {
        var serviceResponceList = JSON.parse(errors);
        var fileContent: string = "";
        serviceResponceList.forEach(element => {
            element.Messages.forEach(message => {
                fileContent = fileContent + message.Description + "\n";
            });
        });
        var blob = new Blob([fileContent], { type: "text/plain;charset=utf-8" });
        var link = document.createElement('a');
        link.href = window.URL.createObjectURL(blob);
        link.download = 'Errors.txt';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    uploadTemplateFile(event) {
        this.files = event.target.files;
        if (this.files.length > 0)
            this.readFile(this.files[0]);
    }


    readFile(file) {
        if (!file.name.endsWith('.csv')) {
            this.notificationService.error(this.languageFileObject.default.App.Dashboard.AgeCareFinance.InvalidFile);
            return;
        }
        if (file.size > 10000000) {
            this.notificationService.error(this.languageFileObject.default.App.Dashboard.AgeCareFinance.FileSizEexceed);
            return;
        }
        this.blockUIService.startBlockUILoader();
        var fileData = new Blob([file]);
        var reader = new FileReader();
        reader.readAsArrayBuffer(fileData);
        reader.onload = function () {
            var binary = "";
            var bytes = new Uint8Array(<ArrayBuffer>reader.result);
            var length = bytes.byteLength;
            for (var i = 0; i < length; i++) {
                binary += String.fromCharCode(bytes[i]);
            }
            this.initializeUpload(file, btoa(binary));
        }.bind(this);
    }

    initializeUpload(file: File, fileBytes: string) {
        const actionUrl = this.configService.ageCareFinanceController + 'GetUploadTemplate';
        const params: any = {
            fileDetail: {
                file: fileBytes,
                originalFileName: file.name,
                fileExtension: file.name.substring(file.name.lastIndexOf('.') + 1, file.name.length),
                fileSize: file.size,
                fileName: "Aged_care_government_fund_top_up" + Date.now().toString() + ".csv",
                fileType: file.type
            }
        };

        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        const msg = {
                            customDisplayMsg: this.languageFileObject.default.App.Dashboard.AgeCareFinance.UploadedSuccessfully,
                            title: this.languageFileObject.default.Shared.ToastrMessages.Title.Success,
                        };
                        this.notificationService.sucess(msg);
                        this.loadFinanceDetails();
                    }
                    else {
                        this.notificationService.errorMultiple(data.messages);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            },
                error => {
                    this.notificationService.error(null);
                });
    }

    downloadUploadedFile(downloadLink: string) {
        if (!_.isEmpty(downloadLink)) {
            window.location.assign(downloadLink);
        }
    }
}
