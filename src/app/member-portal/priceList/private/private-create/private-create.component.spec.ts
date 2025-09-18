import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PrivateCreateComponent } from './private-create.component';

describe('PrivateCreateComponent', () => {
  let component: PrivateCreateComponent;
  let fixture: ComponentFixture<PrivateCreateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ PrivateCreateComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(PrivateCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
