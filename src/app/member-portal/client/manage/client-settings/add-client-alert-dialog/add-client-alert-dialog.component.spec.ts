import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddClientAlertDialogComponent } from './add-client-alert-dialog.component';

describe('AddClientAlertDialogComponent', () => {
  let component: AddClientAlertDialogComponent;
  let fixture: ComponentFixture<AddClientAlertDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AddClientAlertDialogComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AddClientAlertDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
