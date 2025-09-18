import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router, ActivatedRoute } from '@angular/router';
import { GridDataResult, PagerSettings, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { process, State } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-employee-upload-history',
  templateUrl: './employee-upload-history.component.html',
  styleUrls: ['./employee-upload-history.component.scss']
})
export class EmployeeUploadHistoryComponent implements OnInit {

  public gridData: GridDataResult;
  model: any = {};
  private userId: number;

  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;
  public gridDataList: any[];

  public uploadId: number;
  private languageFileObject: any;

  constructor(private router: Router, private _dataService: DataService, private configService: Configuration, private notificationService: NotificationHandlerService, private blockUIService: UILoaderService,
    private storageUser: StorageUserDetailsHandlerService, public _paginationService: PaginationConfigService, private route: ActivatedRoute, private dialogComponent: MatDialog) {
    this.paginationConfig = this._paginationService.updatePagination();
    this.state = this._paginationService.state;
    this.languageFileObject = this.configService.languageFileObject;
  }

  ngOnInit(): void {
    this.uploadId = this.route.snapshot.params['uploadId'];
    this.loadData();
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.state.filter.filters.map(f => (f['field'] === "createdDateWithoutTime" ? f['operator'] = "eq" : f['operator'] = f['operator'])); 
    this.gridData = process(this.model, this.state);
  }

  navigateToPreviousStage() {
    this.router.navigate(['./dashboard/landing']);
  }

  loadData() {
    this.getEmployeeUploadHistory();
  }

  getEmployeeUploadHistory() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.backgroundTaskController + this.configService.getEmployeeUploadHistory;
    const params: any = {
    };
    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.model = data.returnObject;
            this.model.forEach((d) => {
              if(d.createdDate){
                  d.createdDateWithoutTime = new Date(d.createdDate);
                  d.createdDateWithoutTime.setHours(0,0,0,0)
              }
          });
            if(this.uploadId)
              this.model = this.model.filter(x => x.id == this.uploadId);
            this.gridData = process(this.model, this.state);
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

  downloadTemplateFile() {
    this.getUploadTemplateFile();
  }

  downloadErrorData(errors) {
    
    var serviceResponceList = JSON.parse(errors);
    var fileContent: string = "";
    serviceResponceList.forEach(element => {
      fileContent = fileContent + element.ReturnObject.email + " - " + element.Messages[0].Description + "\n";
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

    const files: FileList = event.target.files;

    if(files.length > 0)
      this.readFile(files[0]);

    // Clear the input
    event.target.value = null;

  }

  readFile(file) {

    if(!file.name.endsWith('.xlsx')){
      this.notificationService.error(this.languageFileObject.default.App.Dashboard.Employee.EmployeeUploadHistory.InvalidFile);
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
      this.initializeUploadEmployees(file, btoa(binary));
    }.bind(this);
  }

  initializeUploadEmployees(file: File, fileBytes: string) {

    const actionUrl = this.configService.backgroundTaskController + this.configService.uploadEmployee;

    const params: any = {
      fileDetail: {
        file: fileBytes,
        originalFileName: file.name,
        fileExtension: file.name.substring(file.name.lastIndexOf('.')+1, file.name.length),
        fileSize: file.size,
        fileName: "EmployeeUploadTemplate" + Date.now().toString() + ".xlsx",
        fileType: file.type
      }
    };
    this._dataService.getAllByPost<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {

            this.getEmployeeUploadHistory();
            this.notificationService.sucess(null);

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

  getUploadTemplateFile() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.backgroundTaskController + this.configService.getUploadTemplateFile;
    const params: any = {
    };
    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {

            var bin = atob(data.returnObject);
            var ab = this.s2ab(bin);
            const blob = new Blob([ab], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            var link = document.createElement('a');
            link.href = window.URL.createObjectURL(blob);
            link.download = 'EmployeeUploadTemplate.xlsx';

            document.body.appendChild(link);

            link.click();

            document.body.removeChild(link);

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

  s2ab(s) {
    var buf = new ArrayBuffer(s.length);
    var view = new Uint8Array(buf);
    for (var i = 0; i != s.length; ++i) view[i] = s.charCodeAt(i) & 0xFF;
    return buf;
  }

  clearFilters(){
    this.router.navigate(['./dashboard/employee/employee-upload-history', { }]);
    this.loadData();
  }

}