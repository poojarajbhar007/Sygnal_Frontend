import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateTimeOffDialogComponent } from './create-time-off-dialog.component';

describe('CreateTimeOffDialogComponent', () => {
  let component: CreateTimeOffDialogComponent;
  let fixture: ComponentFixture<CreateTimeOffDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CreateTimeOffDialogComponent]
    });
    fixture = TestBed.createComponent(CreateTimeOffDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
